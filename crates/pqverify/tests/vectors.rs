// Reads fixtures/vectors/*.json (written by `pnpm tsx scripts/ops/export-vectors.ts` from the TS code in packages/core).
use pqverify::{jcs, select_key, verify, Slh};
use serde_json::Value;
use std::path::PathBuf;

fn dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/vectors")
}
fn load(name: &str) -> Value {
    serde_json::from_str(&std::fs::read_to_string(dir().join(name)).unwrap_or_else(|e| panic!("{name}: {e}"))).unwrap()
}

#[test]
fn jcs_matches_typescript_byte_for_byte() {
    let v = load("jcs.json");
    assert_eq!(jcs::canonical(&v["input"]), v["canonical"].as_str().unwrap());
}

#[test]
fn every_vector_matches_its_expectation() {
    let mut n = 0;
    for e in std::fs::read_dir(dir()).unwrap() {
        let p = e.unwrap().path();
        let name = p.file_name().unwrap().to_string_lossy().to_string();
        if name == "jcs.json" || !name.ends_with(".json") {
            continue;
        }
        let v = load(&name);
        let env = &v["envelope"];
        let key = select_key(&v["keys"], env["key_id"].as_str().unwrap()).expect("key");
        let r = verify(env, &v["payload"], key);
        let x = &v["expect"];
        assert_eq!(r.ok(), x["ok"].as_bool().unwrap(), "{name}: ok ({:?})", r.reasons);
        if let Some(b) = x["payload_matches"].as_bool() { assert_eq!(r.payload_matches, b, "{name}: payload"); }
        if let Some(b) = x["ml_dsa_65"].as_bool() { assert_eq!(r.mldsa, b, "{name}: ml-dsa"); }
        match &x["slh_dsa_sha2_128s"] {
            Value::Bool(true) => assert_eq!(r.slh, Slh::Valid, "{name}: slh"),
            Value::Bool(false) => assert_eq!(r.slh, Slh::Invalid, "{name}: slh"),
            Value::String(s) if s == "pending" => assert_eq!(r.slh, Slh::Pending, "{name}: slh"),
            _ => {}
        }
        n += 1;
    }
    assert!(n >= 4, "expected at least 4 vectors, ran {n}");
}
