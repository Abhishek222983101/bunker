//! pqverify <file.json | URL | -> [--keys <file|URL>]
use pqverify::{select_key, verify, Slh};
use serde_json::Value;
use std::io::Read;
use std::process::{exit, Command};

fn load(src: &str) -> Result<String, String> {
    if src == "-" {
        let mut s = String::new();
        std::io::stdin().read_to_string(&mut s).map_err(|e| e.to_string())?;
        Ok(s)
    } else if src.starts_with("http://") || src.starts_with("https://") {
        // curl keeps the binary free of a TLS stack
        let o = Command::new("curl").args(["-fsSL", "--max-time", "30", src]).output().map_err(|e| format!("curl: {e}"))?;
        if !o.status.success() {
            return Err(format!("GET {src} failed: {}", String::from_utf8_lossy(&o.stderr).trim()));
        }
        String::from_utf8(o.stdout).map_err(|e| e.to_string())
    } else {
        std::fs::read_to_string(src).map_err(|e| format!("{src}: {e}"))
    }
}

fn tick(ok: bool) -> &'static str {
    if ok { "PASS" } else { "FAIL" }
}

fn run() -> Result<bool, String> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let mut src = None;
    let mut keys_src = None;
    let mut i = 0;
    while i < args.len() {
        match args[i].as_str() {
            "--keys" => { i += 1; keys_src = args.get(i).cloned(); }
            "-h" | "--help" => return Err("usage: pqverify <file.json | https://host/api/r/reports/<id> | -> [--keys <file|URL>]".into()),
            s => src = Some(s.to_string()),
        }
        i += 1;
    }
    let src = src.ok_or("usage: pqverify <file.json | https://host/api/r/reports/<id> | -> [--keys <file|URL>]")?;
    let rec: Value = serde_json::from_str(&load(&src)?).map_err(|e| format!("not JSON: {e}"))?;
    let env = rec.get("envelope").ok_or("no `envelope` in input")?;
    let payload = rec.get("payload").ok_or("no `payload` in input")?;
    let signer = env["signer"].as_str().unwrap_or("?");
    let kid = env["key_id"].as_str().ok_or("envelope has no key_id")?;

    // Keys: explicit --keys, else the same origin's /api/r/keys/<signer> for a URL, else the record's embedded signer_key, else a `keys` field.
    let (keys, origin): (Value, String) = if let Some(k) = keys_src {
        (serde_json::from_str(&load(&k)?).map_err(|e| e.to_string())?, k)
    } else if src.starts_with("http") && src.contains("/api/r/") {
        let base = &src[..src.find("/api/r/").unwrap()];
        let u = format!("{base}/api/r/keys/{signer}");
        (serde_json::from_str(&load(&u)?).map_err(|e| e.to_string())?, u)
    } else if let Some(k) = rec.get("keys").or_else(|| rec.get("signer_key")) {
        (k.clone(), "embedded in the input (not independent)".into())
    } else {
        return Err("no public keys: pass --keys <file|URL>".into());
    };
    let key = select_key(&keys, kid).ok_or_else(|| format!("no public key with key_id {kid}"))?;
    let r = verify(env, payload, key);

    println!("envelope  kind={} signer={signer} key_id={kid}", env["kind"].as_str().unwrap_or("?"));
    println!("keys      {origin}");
    println!("payload   sha384 recomputed from RFC 8785 canonical form: {}", tick(r.payload_matches));
    println!("key_id    sha256(pk_mldsa || pk_slh)[0..32]: {}", tick(r.key_id_matches));
    println!("ML-DSA-65      {}", tick(r.mldsa));
    match r.slh {
        Slh::Valid => println!("SLH-DSA-128s   PASS"),
        Slh::Invalid => println!("SLH-DSA-128s   FAIL"),
        Slh::Pending => println!("SLH-DSA-128s   PENDING (countersignature not attached yet)"),
    }
    for x in &r.reasons { println!("  - {x}"); }
    println!("RESULT    {}", tick(r.ok()));
    Ok(r.ok())
}

fn main() {
    match run() {
        Ok(true) => {}
        Ok(false) => exit(1),
        Err(e) => { eprintln!("pqverify: {e}"); exit(2) }
    }
}
