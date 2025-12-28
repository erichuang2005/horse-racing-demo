// Generate missing English audio with different voice
const fs = require('fs');
const path = require('path');
const https = require('https');

const API_KEY = 'sk_518acff32b89900dd76791267afe3781bdf8bc706e6311cb';
const VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // Bella - clear female voice

const MISSING_SCRIPTS = {
    dispute_tee: `For high-value disputes, a TEE Validator running in AWS Nitro Enclave re-executes the bet decision logic. This hardware-secured computation produces an attestation that cannot be faked.`,
    dispute_verdict: `The verdict is delivered: Operator decision was CORRECT. The bet arrived 50 milliseconds AFTER market close. The TEE attestation is posted on-chain. The user can independently verify this proof.`,
    conclusion: `Thank you for watching. You've seen the complete micro-betting workflow: Privy for frictionless login, Caton C3 for sub-500-millisecond video, x402 for instant micropayments, STB TEE for hardware security, and ERC-8004 for on-chain dispute resolution. This technology makes fair, transparent, low-latency betting possible at any scale.`
};

const audioDir = path.join(__dirname, 'public', 'audio');

function generateAudio(text, filename) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            text: text,
            model_id: 'eleven_multilingual_v2',
            voice_settings: { stability: 0.5, similarity_boost: 0.75 }
        });

        const req = https.request({
            hostname: 'api.elevenlabs.io',
            path: `/v1/text-to-speech/${VOICE_ID}`,
            method: 'POST',
            headers: {
                'Accept': 'audio/mpeg',
                'Content-Type': 'application/json',
                'xi-api-key': API_KEY
            }
        }, (res) => {
            if (res.statusCode !== 200) {
                let err = '';
                res.on('data', c => err += c);
                res.on('end', () => reject(new Error(`${res.statusCode}: ${err.substring(0, 200)}`)));
                return;
            }
            const file = fs.createWriteStream(path.join(audioDir, filename));
            res.pipe(file);
            file.on('finish', () => { file.close(); console.log(`✓ ${filename}`); resolve(); });
        });
        req.on('error', reject);
        req.write(postData);
        req.end();
    });
}

async function main() {
    console.log('=== Generating Missing English Audio (Bella voice) ===\n');

    for (const [key, text] of Object.entries(MISSING_SCRIPTS)) {
        try {
            await generateAudio(text, `en_${key}.mp3`);
            await new Promise(r => setTimeout(r, 1000)); // slower rate
        } catch (e) {
            console.log(`✗ en_${key}: ${e.message}`);
        }
    }

    console.log('\n=== Done! ===');
}

main();
