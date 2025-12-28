// ElevenLabs Chinese Audio Generator for Horse Racing Demo
const fs = require('fs');
const path = require('path');
const https = require('https');

const API_KEY = 'sk_518acff32b89900dd76791267afe3781bdf8bc706e6311cb';
const VOICE_ID = 'Xb7hH8MSUJpSbSDYk0k2'; // Charlotte - multilingual

const SCRIPTS = {
    intro: `欢迎观看赛马微投注演示。微投注允许用户在快节奏的赛事如赛马上下注，金额可低至一美元。挑战是什么？传统视频流有12到15秒的延迟，但投注窗口只有30秒就会关闭。我们的解决方案结合了超低延迟视频、即时微支付和区块链验证。`,
    problem: `我们解决的问题是：每100毫秒的延迟每年给运营商造成500万到1000万美元的损失，包括被拒绝的投注和争议。用户在延迟的视频流上看到比赛结果，而他们的投注还未确认。通过我们的技术，我们将延迟降低到500毫秒以下，并提供公平性的密码学证明。`,
    privy_intro: `第一阶段：使用Privy进行用户注册。用户可以通过Google、Apple或电子邮件登录。不需要加密货币经验。Privy自动创建一个由设备硬件保护的嵌入式钱包。无需管理或担心丢失助记词。`,
    privy_login: `用户使用Google账户登录。几秒钟内，一个Web3钱包被创建，持有他们的USDC余额。100美元准备投注。钱包地址源自他们的社交登录，可在所有集成应用中使用。`,
    caton_intro: `第二阶段：Caton C3超低延迟视频。我们的技术在500毫秒内传输赛事视频，而传统流媒体需要12秒。这是通过AI驱动的多路径优化和前向纠错实现的。`,
    caton_delivery: `赛事信号在香港赛马会被接收。Caton的CRS网关对视频进行编码并提取帧元数据。每一帧都被哈希以创建延迟证明。CVP骨干网将视频流通过最佳路径路由到新加坡，实时避开拥塞。`,
    caton_frames: `帧1001现已传输。哈希值为0x7a3b...这个哈希将用于证明在此时间戳显示的确切视频内容。每16毫秒，就会捕获并哈希一个新帧。`,
    odds_intro: `第三阶段：实时赔率和市场状态。随着比赛临近，赔率使用ksqlDB流处理实时计算。市场目前开放，3号马的赔率为3.5。`,
    odds_update: `赔率与视频时间线同步以防止剧透。用户无法在能够投注之前看到结果。时间线服务确保所有参与者的时机公平。`,
    bet_intro: `第四阶段：使用x402和机顶盒TEE下注。用户决定在3号马胜出上投注1美元。投注被发送到他们的机顶盒进行安全确认。`,
    bet_stb: `机顶盒在电视屏幕上显示投注信息。用户按下遥控器上的确定键确认。在机顶盒的可信执行环境内，生成安全签名。这个硬件支持的签名无法被伪造或截获。`,
    bet_x402: `x402微支付协议立即结算投注。交易成本：0.01美分，相比信用卡的30美分。投注与视频帧哈希的加密链接一起被记录。`,
    bet_accepted: `投注已接受！用户余额从100美元减少到99美元。如果3号马获胜，赔付将为3.50美元。投注现已不可变地记录在区块链上。`,
    race_start: `第五阶段：比赛。起跑门打开，马匹向第一个弯道冲刺。观看视频播放器。低于500毫秒的延迟意味着您比传统观众更早看到比赛进展。`,
    race_progress: `3号马在最后一个弯道移动到第三位。实时赔率随比赛进展调整。微型市场每50毫秒更新一次。`,
    race_finish: `终点冲刺！3号马获胜！结果在2秒内确认。结算立即开始。`,
    settlement: `第六阶段：即时结算。3.50美元的赔付自动转入用户的Privy钱包。他们的余额从99美元更新为102.50美元。结算证明记录在Base L2区块链上。`,
    dispute_intro: `第七阶段：使用ERC-8004进行争议解决。如果投注被拒绝而用户不同意怎么办？让我们模拟一个争议。用户声称他们的投注在市场关闭前下达，但被拒绝了。`,
    dispute_claim: `用户的声明：我在14:32:55.240 UTC下注。市场在14:32:56.000 UTC关闭。那是关闭前760毫秒。为什么我被拒绝了？`,
    dispute_proof: `查询ERC-8004验证注册表。延迟证明数据显示在投注时传递给用户的确切视频帧。帧哈希、赔率哈希和时间戳都在链上且不可变。`,
    dispute_tee: `对于高价值争议，运行在AWS Nitro安全区的TEE验证器重新执行投注决策逻辑。这种硬件保护的计算产生无法伪造的证明。`,
    dispute_verdict: `裁决已出：运营商决定正确。投注在市场关闭后50毫秒到达。TEE证明被发布到链上。用户可以独立验证此证明。`,
    conclusion: `感谢观看。您已看到完整的微投注工作流程：Privy实现无摩擦登录，Caton C3实现低于500毫秒的视频传输，x402实现即时微支付，机顶盒TEE提供硬件安全，ERC-8004实现链上争议解决。这项技术使公平、透明、低延迟的投注在任何规模都成为可能。`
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
    console.log('=== Generating Chinese Audio (Horse Racing Demo) ===\n');

    for (const [key, text] of Object.entries(SCRIPTS)) {
        try {
            await generateAudio(text, `zh_${key}.mp3`);
            await new Promise(r => setTimeout(r, 700));
        } catch (e) {
            console.log(`✗ zh_${key}: ${e.message}`);
        }
    }

    console.log('\n=== Done! ===');
}

main();
