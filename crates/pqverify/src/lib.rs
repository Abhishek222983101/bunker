//! pqverify: independent verifier for Bunker envelopes (ARCH §9.1).
//! Message = utf8("bunker/v1/"+kind) || 0x00 || sha384(JCS(payload)); both signatures cover it.
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use fips204::ml_dsa_65;
use fips204::traits::{SerDes as _, Verifier as _};
use fips205::slh_dsa_sha2_128s as slh;
use fips205::traits::{SerDes as _, Verifier as _};
use serde_json::{json, Value};
use sha2::{Digest, Sha256, Sha384};

pub mod jcs;

#[derive(Debug, Clone, PartialEq)]
pub enum Slh {
    Valid,
    Invalid,
    Pending,
}

#[derive(Debug)]
pub struct Report {
    pub payload_matches: bool,
    pub key_id_matches: bool,
    pub mldsa: bool,
    pub slh: Slh,
    pub reasons: Vec<String>,
}

impl Report {
    /// Same rule as packages/core verifyEnvelope: ML-DSA must pass, SLH may be pending but never invalid.
    pub fn ok(&self) -> bool {
        self.payload_matches && self.key_id_matches && self.mldsa && self.slh != Slh::Invalid
    }
    pub fn to_json(&self) -> Value {
        json!({
            "ok": self.ok(),
            "payload_matches": self.payload_matches,
            "key_id_matches": self.key_id_matches,
            "ml_dsa_65": self.mldsa,
            "slh_dsa_sha2_128s": match self.slh { Slh::Valid => json!(true), Slh::Invalid => json!(false), Slh::Pending => json!("pending") },
            "reasons": self.reasons,
        })
    }
}

pub fn signing_message(kind: &str, digest: &[u8]) -> Vec<u8> {
    let mut m = format!("bunker/v1/{kind}").into_bytes();
    m.push(0);
    m.extend_from_slice(digest);
    m
}

/// Pick the key whose key_id matches the envelope from a keys response `{keys:[..]}`, an array, or one key object.
pub fn select_key<'a>(keys: &'a Value, key_id: &str) -> Option<&'a Value> {
    let list: Vec<&Value> = match keys {
        Value::Array(a) => a.iter().collect(),
        Value::Object(o) if o.contains_key("keys") => keys["keys"].as_array()?.iter().collect(),
        Value::Object(_) => vec![keys],
        _ => return None,
    };
    list.into_iter().find(|k| k["key_id"].as_str() == Some(key_id))
}

pub fn verify(envelope: &Value, payload: &Value, key: &Value) -> Report {
    let mut r = Report { payload_matches: false, key_id_matches: false, mldsa: false, slh: Slh::Pending, reasons: vec![] };
    let kind = envelope["kind"].as_str().unwrap_or("");
    let digest = Sha384::digest(jcs::canonical(payload).as_bytes());
    r.payload_matches = hex::encode(digest) == envelope["payload_sha384"].as_str().unwrap_or("");
    if !r.payload_matches {
        r.reasons.push("payload hash mismatch".into());
    }
    let (pk_m, pk_s) = match (
        key["ml_dsa_65"].as_str().and_then(|s| B64.decode(s).ok()),
        key["slh_dsa_sha2_128s"].as_str().and_then(|s| B64.decode(s).ok()),
    ) {
        (Some(a), Some(b)) => (a, b),
        _ => {
            r.reasons.push("public key missing or not base64".into());
            r.slh = Slh::Invalid;
            return r;
        }
    };
    let kid = hex::encode(Sha256::digest([pk_m.as_slice(), pk_s.as_slice()].concat()));
    r.key_id_matches = kid[..32] == *envelope["key_id"].as_str().unwrap_or("");
    if !r.key_id_matches {
        r.reasons.push("key_id does not match the public keys".into());
    }
    let msg = signing_message(kind, &digest);

    r.mldsa = (|| {
        let pk = ml_dsa_65::PublicKey::try_from_bytes(pk_m.as_slice().try_into().ok()?).ok()?;
        let sig: [u8; ml_dsa_65::SIG_LEN] = B64.decode(envelope["sigs"]["ml_dsa_65"].as_str()?).ok()?.try_into().ok()?;
        Some(pk.verify(&msg, &sig, &[]))
    })()
    .unwrap_or(false);
    if !r.mldsa {
        r.reasons.push("ML-DSA-65 signature invalid".into());
    }

    match envelope["sigs"]["slh_dsa_sha2_128s"].as_str() {
        Some(s) => {
            let ok = (|| {
                let pk = slh::PublicKey::try_from_bytes(pk_s.as_slice().try_into().ok()?).ok()?;
                let sig: [u8; slh::SIG_LEN] = B64.decode(s).ok()?.try_into().ok()?;
                Some(pk.verify(&msg, &sig, &[]))
            })()
            .unwrap_or(false);
            r.slh = if ok { Slh::Valid } else { Slh::Invalid };
            if !ok {
                r.reasons.push("SLH-DSA-128s signature invalid".into());
            }
        }
        None => r.slh = Slh::Pending,
    }
    r
}

/// Verify a record `{envelope, payload}` (a /api/r/reports/<id> response works as-is) against a keys document.
pub fn verify_record(record_json: &str, keys_json: &str) -> Result<Report, String> {
    let rec: Value = serde_json::from_str(record_json).map_err(|e| format!("record is not JSON: {e}"))?;
    let keys: Value = serde_json::from_str(keys_json).map_err(|e| format!("keys are not JSON: {e}"))?;
    let env = rec.get("envelope").ok_or("record has no `envelope`")?;
    let payload = rec.get("payload").ok_or("record has no `payload`")?;
    let kid = env["key_id"].as_str().ok_or("envelope has no key_id")?;
    let key = select_key(&keys, kid).ok_or_else(|| format!("no public key with key_id {kid}"))?;
    Ok(verify(env, payload, key))
}

#[cfg(feature = "wasm")]
mod wasm {
    use wasm_bindgen::prelude::*;
    /// `verify_envelope(recordJson, keysJson) -> JSON string`; never throws.
    #[wasm_bindgen]
    pub fn verify_envelope(record_json: &str, keys_json: &str) -> String {
        match super::verify_record(record_json, keys_json) {
            Ok(r) => r.to_json().to_string(),
            Err(e) => serde_json::json!({ "ok": false, "error": e, "reasons": [e] }).to_string(),
        }
    }
}
