// ElevenLabs Audio Generator for Horse Racing Demo
const fs = require('fs');
const path = require('path');
const https = require('https');

const API_KEY = 'sk_518acff32b89900dd76791267afe3781bdf8bc706e6311cb';
const VOICE_ID = '21m00Tcm4TlvDq8ikWAM'; // Rachel - professional

const SCRIPTS = {
    intro: `Welcome to the Horse Racing Micro-Betting demonstration. Micro-betting allows users to place small bets, as low as one dollar, on fast-moving events like horse racing. The challenge? Traditional video streaming has 12 to 15 seconds of delay, but betting windows close in just 30 seconds. Our solution combines ultra-low latency video, instant micropayments, and blockchain verification.`,
    problem: `Here's the problem we solve: every 100 milliseconds of latency costs operators 5 to 10 million dollars annually in rejected bets and disputes. Users see race outcomes on delayed streams before their bets are confirmed. With our technology, we reduce latency to under 500 milliseconds and provide cryptographic proof of fairness.`,
    privy_intro: `Phase 1: User Onboarding with Privy. Users log in with Google, Apple, or email. No cryptocurrency experience needed. Privy automatically creates an embedded wallet secured by the device's hardware. No seed phrases to manage or lose.`,
    privy_login: `The user logs in with their Google account. Within seconds, a Web3 wallet is created, holding their USDC balance. One hundred dollars ready to bet. The wallet address is derived from their social login, portable across all integrated apps.`,
    caton_intro: `Phase 2: Ultra-Low Latency Video with Caton C3. Our technology delivers race video in under 500 milliseconds, compared to 12 seconds for traditional streaming. This is achieved through AI-driven multi-path optimization and forward error correction.`,
    caton_delivery: `The race feed is ingested at the Hong Kong Jockey Club. Caton's CRS Gateway encodes the video and extracts frame metadata. Each frame is hashed to create proof-of-latency. The CVP backbone routes the stream through optimal paths to Singapore, avoiding congestion in real-time.`,
    caton_frames: `Frame 1001 is now delivered. The hash is 0x7a3b... This hash will be used later to prove exactly what video content was shown at this timestamp. Every 16 milliseconds, a new frame is captured and hashed.`,
    odds_intro: `Phase 3: Live Odds and Market State. As the race approaches, odds are calculated in real-time using ksqlDB stream processing. The market is currently OPEN at 3.5 odds for Horse number 3.`,
    odds_update: `The odds are synchronized with the video timeline to prevent spoilers. Users cannot see outcomes before they can bet. The Timeline Service ensures fair timing for all participants.`,
    bet_intro: `Phase 4: Placing a Bet with x402 and STB TEE. The user decides to bet one dollar on Horse number 3 to win. The bet is sent to their Set-Top Box for secure confirmation.`,
    bet_stb: `The Set-Top Box displays the bet on the TV screen. The user confirms by pressing OK on their remote. Inside the STB's Trusted Execution Environment, a secure signature is generated. This hardware-backed signature cannot be forged or intercepted.`,
    bet_x402: `The x402 micropayment protocol settles the bet instantly. Transaction cost: 0.01 cents, compared to 30 cents for credit cards. The bet is recorded with a cryptographic link to the video frame hash.`,
    bet_accepted: `Bet accepted! The user's balance decreases from 100 dollars to 99 dollars. If Horse number 3 wins, the payout will be 3 dollars and 50 cents. The bet is now immutably logged on the blockchain.`,
    race_start: `Phase 5: The Race. The gates open and horses sprint toward the first turn. Watch the video player. Sub-500 millisecond latency means you see the action before traditional viewers.`,
    race_progress: `Horse number 3 moves into third position around the final bend. The real-time odds adjust as the race progresses. Micro-markets update every 50 milliseconds.`,
    race_finish: `Photo finish! And Horse number 3 wins! The result is confirmed within 2 seconds. Settlement begins immediately.`,
    settlement: `Phase 6: Instant Settlement. The payout of 3 dollars and 50 cents is automatically transferred to the user's Privy wallet. Their balance updates from 99 dollars to 102 dollars and 50 cents. Settlement proof is recorded on the Base L2 blockchain.`,
    dispute_intro: `Phase 7: Dispute Resolution with ERC-8004. What if a bet is rejected and the user disagrees? Let's simulate a dispute. A user claims their bet was placed before market close but was rejected.`,
    dispute_claim: `The user's claim: I bet at 14:32:55.240 UTC. The market closed at 14:32:56.000 UTC. That's 760 milliseconds before close. Why was I rejected?`,
    dispute_proof: `The ERC-8004 Validation Registry is queried. Proof-of-Latency data shows the exact video frame delivered to the user at bet time. The frame hash, odds hash, and timestamps are all on-chain and immutable.`,
    dispute_tee: `For high-value disputes, a TEE Validator running in AWS Nitro Enclave re-executes the bet decision logic. This hardware-secured computation produces an attestation that cannot be faked.`,
    dispute_verdict: `The verdict is delivered: Operator decision was CORRECT. The bet arrived 50 milliseconds AFTER market close. The TEE attestation is posted on-chain. The user can independently verify this proof.`,
    conclusion: `Thank you for watching. You've seen the complete micro-betting workflow: Privy for frictionless login, Caton C3 for sub-500-millisecond video, x402 for instant micropayments, STB TEE for hardware security, and ERC-8004 for on-chain dispute resolution. This technology makes fair, transparent, low-latency betting possible at any scale.`
};

const audioDir = path.join(__dirname, 'public', 'audio');
if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir, { recursive: true });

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
                res.on('end', () => reject(new Error(`${res.statusCode}: ${err.substring(0, 100)}`)));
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
    console.log('=== Generating English Audio (Horse Racing Demo) ===\n');

    for (const [key, text] of Object.entries(SCRIPTS)) {
        try {
            await generateAudio(text, `en_${key}.mp3`);
            await new Promise(r => setTimeout(r, 700));
        } catch (e) {
            console.log(`✗ en_${key}: ${e.message}`);
        }
    }

    console.log('\n=== Done! ===');
    console.log(`Files: ${audioDir}`);
}

main();
