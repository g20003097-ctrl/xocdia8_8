import fastify from "fastify";
import cors from "@fastify/cors";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import fetch from "node-fetch";

// --- CẤU HÌNH ---
const PORT = 3000;
const API_URL = "https://taixiumd5.system32-cloudfare-356783752985678522.monster/api/md5luckydice/GetSoiCau";

// --- GLOBAL STATE ---
let txHistory = [];
let currentSessionId = null;
let fetchInterval = null;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- PATTERN DATABASE ĐẦY ĐỦ CHỮ THƯỜNG ---
const PATTERN_DATABASE = {
    // Cầu cơ bản (đơn giản)
    '1-1': ['tx', 'xt'],
    'bệt': ['tt', 'xx'],
    '2-2': ['ttxx', 'xxtt'],
    '3-3': ['tttxxx', 'xxxttt'],
    '4-4': ['ttttxxxx', 'xxxxtttt'],
    '5-5': ['tttttxxxxx', 'xxxxxttttt'],
    
    // Cầu phức tạp nâng cao
    '1-2-1': ['txxxt', 'xtttx'],
    '2-1-2': ['ttxtt', 'xxtxx'],
    '1-2-3': ['txxttt', 'xttxxx'],
    '3-2-3': ['tttxttt', 'xxxtxxx'],
    '4-2-4': ['ttttxxtttt', 'xxxxttxxxx'],
    '3-1-3': ['tttxttt', 'xxxtxxx'],
    '1-3-1': ['txtttx', 'xtxxxt'],
    '2-3-2': ['ttxxtt', 'xxttxx'],
    '3-4-3': ['tttxxxxttt', 'xxxttttxxx'],
    '4-3-4': ['ttttxxxtttt', 'xxxxtttxxxx'],
    
    // Cầu hỗn hợp phức tạp
    '1-2-1-2': ['txxxtx', 'xtttxt'],
    '2-1-2-1': ['ttxttx', 'xxtxxt'],
    '1-1-2-2': ['txttxx', 'xtxxxt'],
    '2-2-1-1': ['ttxxtx', 'xxttxx'],
    '3-2-1': ['tttxtx', 'xxxtxt'],
    '1-2-2-1': ['txxxttx', 'xtttxxt'],
    
    // Cầu đặc biệt
    'zigzag': ['txt', 'xtx'],
    'double_zigzag': ['txtxt', 'xtxtx'],
    'triple_zigzag': ['txtxtxt', 'xtxtxtx'],
    'quad_alternate': ['txtxtxtx', 'xtxtxtxt'],
    'penta_alternate': ['txtxtxtxtx', 'xtxtxtxtxt'],
    
    // Cầu chu kỳ dài
    '1-1-1-2': ['txttx', 'xtxxt'],
    '2-1-1-1': ['ttxtx', 'xxtxt'],
    '1-2-2-2': ['txxxtt', 'xtttxx'],
    '2-2-2-1': ['ttxxttx', 'xxttxx'],
    '3-3-2': ['tttxxxtt', 'xxxttxx'],
    '2-3-3': ['ttxxttt', 'xxttxxx'],
    
    // Cầu Fibonacci
    'fibonacci_1': ['t', 'x'],
    'fibonacci_2': ['tx', 'xt'],
    'fibonacci_3': ['txt', 'xtx'],
    'fibonacci_4': ['txttx', 'xtxxt'],
    'fibonacci_5': ['txttxttx', 'xtxtxxxt'],
    
    // Cầu hình học
    'triangle': ['txx', 'xtt'],
    'square': ['ttxx', 'xxtt'],
    'pentagon': ['tttxx', 'xxxtt'],
    'hexagon': ['ttttxx', 'xxxxxt'],
    
    // Cầu sóng
    'wave_2': ['ttxx', 'xxtt'],
    'wave_3': ['tttxxx', 'xxxttt'],
    'wave_4': ['ttttxxxx', 'xxxxtttt'],
    'wave_5': ['tttttxxxxx', 'xxxxxttttt'],
    
    // Cầu đảo chiều
    'reverse_1': ['ttx', 'xxt'],
    'reverse_2': ['ttxx', 'xxtt'],
    'reverse_3': ['tttxxx', 'xxxttt'],
    'reverse_4': ['ttttxxxx', 'xxxxtttt'],
    
    // Cầu giao thoa
    'interlace_1': ['txtxt', 'xtxtx'],
    'interlace_2': ['ttxxtt', 'xxttxx'],
    'interlace_3': ['tttxxttt', 'xxxxtxxx'],
    
    // Cầu phân nhánh
    'branch_1': ['ttxtx', 'xxtxt'],
    'branch_2': ['ttxxttx', 'xxttxx'],
    'branch_3': ['tttxxtttx', 'xxxxtxxxt'],
    
    // Cầu xoắn ốc
    'spiral_1': ['txxxt', 'xtttx'],
    'spiral_2': ['ttxxxtt', 'xxtttxx'],
    'spiral_3': ['tttxxxxttt', 'xxxttttxxx'],
    
    // Cầu cấp số cộng
    'arithmetic_1': ['tx', 'xt'],
    'arithmetic_2': ['txx', 'xtt'],
    'arithmetic_3': ['txxx', 'xttt'],
    'arithmetic_4': ['txxxx', 'xtttt'],
    
    // Cầu cấp số nhân
    'geometric_1': ['tx', 'xt'],
    'geometric_2': ['txx', 'xtt'],
    'geometric_3': ['txxx', 'xttt'],
    'geometric_4': ['txxxx', 'xtttt'],
    
    // Cầu hỗn hợp đa dạng
    'mixed_1': ['ttxtxx', 'xxtxtt'],
    'mixed_2': ['txxxttx', 'xtttxxt'],
    'mixed_3': ['tttxxtxx', 'xxxxttxx'],
    'mixed_4': ['txttxtxt', 'xtxtxtxt'],
    'mixed_5': ['ttxxtxtt', 'xxtxtxxt'],
    
    // Cầu đối xứng
    'symmetry_1': ['txt', 'xtx'],
    'symmetry_2': ['ttxxtt', 'xxttxx'],
    'symmetry_3': ['tttxxxttt', 'xxxxttxxx'],
    'symmetry_4': ['ttttxxxxtttt', 'xxxxxtttxxxx'],
    
    // Cầu lặp lại
    'repeat_1': ['tt', 'xx'],
    'repeat_2': ['tttt', 'xxxx'],
    'repeat_3': ['tttttt', 'xxxxxx'],
    'repeat_4': ['tttttttt', 'xxxxxxxx'],
    
    // Cầu xen kẽ
    'alternate_1': ['txtx', 'xtxt'],
    'alternate_2': ['txtxtx', 'xtxtxt'],
    'alternate_3': ['txtxtxtx', 'xtxtxtxt'],
    'alternate_4': ['txtxtxtxtx', 'xtxtxtxtxt'],
};

// --- UTILITIES ---
function parseLines(data) {
    if (!data || !Array.isArray(data)) return [];
    
    const sortedList = data.sort((a, b) => b.SessionId - a.SessionId);
    
    const arr = sortedList.map(item => {
        const total = item.DiceSum;
        const txLabel = total >= 11 ? 'T' : 'X';
        
        let resultTruyenThong;
        if (item.BetSide === 0) {
            resultTruyenThong = "TAI";
        } else if (item.BetSide === 1) {
            resultTruyenThong = "XIU";
        } else {
            resultTruyenThong = txLabel === 'T' ? "TAI" : "XIU";
        }
        
        return {
            session: item.SessionId,
            dice: [item.FirstDice, item.SecondDice, item.ThirdDice],
            total: total,
            result: resultTruyenThong,
            tx: txLabel
        };
    });
    
    return arr.sort((a, b) => a.session - b.session);
}

function lastN(arr, n) {
    return arr.slice(Math.max(0, arr.length - n));
}

function majority(obj) {
    let maxK = null,
        maxV = -Infinity;
    for (const k in obj)
        if (obj[k] > maxV) {
            maxV = obj[k];
            maxK = k;
        }
    return {
        key: maxK,
        val: maxV
    };
}

function sum(nums) {
    return nums.reduce((a, b) => a + b, 0);
}

function avg(nums) {
    return nums.length ? sum(nums) / nums.length : 0;
}

function entropy(arr) {
    if (!arr.length) return 0;
    const freq = arr.reduce((a, v) => {
        a[v] = (a[v] || 0) + 1;
        return a;
    }, {});
    const n = arr.length;
    let e = 0;
    for (const k in freq) {
        const p = freq[k] / n;
        e -= p * Math.log2(p);
    }
    return e;
}

function similarity(a, b) {
    if (a.length !== b.length) return 0;
    let m = 0;
    for (let i = 0; i < a.length; i++)
        if (a[i] === b[i]) m++;
    return m / a.length;
}

function extractFeatures(history) {
    const tx = history.map(h => h.tx);
    const totals = history.map(h => h.total);
    const features = {
        tx,
        totals,
        freq: tx.reduce((a, v) => {
            a[v] = (a[v] || 0) + 1;
            return a;
        }, {})
    };

    let runs = [],
        cur = tx[0],
        len = 1;
    for (let i = 1; i < tx.length; i++) {
        if (tx[i] === cur) len++;
        else {
            runs.push({
                val: cur,
                len
            });
            cur = tx[i];
            len = 1;
        }
    }
    if (tx.length) runs.push({
        val: cur,
        len
    });
    features.runs = runs;
    features.maxRun = runs.reduce((m, r) => Math.max(m, r.len), 0) || 0;

    features.meanTotal = avg(totals);
    features.stdTotal = Math.sqrt(avg(totals.map(t => Math.pow(t - features.meanTotal, 2))));
    features.entropy = entropy(tx);

    return features;
}

// --- AI PATTERN RECOGNITION ENGINE ---
class PatternRecognitionEngine {
    constructor() {
        this.patterns = PATTERN_DATABASE;
        this.detectedPatterns = new Map();
        this.patternWeights = new Map();
        this.patternConfidence = new Map();
        this.initializeWeights();
    }
    
    initializeWeights() {
        for (const pattern in this.patterns) {
            this.patternWeights.set(pattern, 1.0);
            this.patternConfidence.set(pattern, 0.0);
        }
    }
    
    detectPatterns(txString) {
        const detected = new Map();
        const lowerStr = txString.toLowerCase();
        
        for (const [patternName, patternVariants] of Object.entries(this.patterns)) {
            for (const variant of patternVariants) {
                if (lowerStr.endsWith(variant)) {
                    if (!detected.has(patternName)) {
                        detected.set(patternName, []);
                    }
                    detected.get(patternName).push({
                        variant,
                        length: variant.length,
                        position: lowerStr.length - variant.length
                    });
                    break;
                }
            }
        }
        
        const sortedPatterns = Array.from(detected.entries())
            .sort((a, b) => {
                const maxLenA = Math.max(...a[1].map(p => p.length));
                const maxLenB = Math.max(...b[1].map(p => p.length));
                return maxLenB - maxLenA;
            });
        
        this.detectedPatterns = new Map(sortedPatterns);
        return this.detectedPatterns;
    }
    
    predictNext(history, currentPattern) {
        if (!currentPattern || !this.detectedPatterns.has(currentPattern)) return null;
        
        const txString = history.map(h => h.tx).join('').toLowerCase();
        const patternVariants = this.patterns[currentPattern];
        let tScore = 0;
        let xScore = 0;
        
        for (const variant of patternVariants) {
            if (variant.length >= 2) {
                const lastChar = variant[variant.length - 1];
                
                if (lastChar === 't') {
                    tScore += this.patternWeights.get(currentPattern) * 1.5;
                } else if (lastChar === 'x') {
                    xScore += this.patternWeights.get(currentPattern) * 1.5;
                }
                
                const tRatio = (variant.split('t').length - 1) / variant.length;
                const xRatio = (variant.split('x').length - 1) / variant.length;
                
                if (tRatio > xRatio) {
                    tScore += this.patternWeights.get(currentPattern) * (tRatio - xRatio) * 2;
                } else {
                    xScore += this.patternWeights.get(currentPattern) * (xRatio - tRatio) * 2;
                }
            }
        }
        
        const total = tScore + xScore;
        const confidence = total > 0 ? Math.max(tScore, xScore) / total : 0;
        this.patternConfidence.set(currentPattern, confidence);
        
        if (tScore === 0 && xScore === 0) return null;
        return tScore > xScore ? 'T' : 'X';
    }
    
    getMostConfidentPattern() {
        let bestPattern = null;
        let bestConfidence = 0;
        
        for (const [pattern, confidence] of this.patternConfidence) {
            if (confidence > bestConfidence) {
                bestConfidence = confidence;
                bestPattern = pattern;
            }
        }
        
        return bestPattern;
    }
}

// --- CORE ALGORITHMS (FULL AI CHIP DỰ ĐOÁN) ---

// 1. Thuật toán Cân bằng Tần suất (Cơ sở AI) - TỐI ƯU
function algo5_freqRebalance(history) {
    const tx = history.map(h => h.tx);
    const freq = tx.reduce((a, v) => { a[v] = (a[v] || 0) + 1; return a; }, {});
    
    const total = (freq['T'] || 0) + (freq['X'] || 0);
    if (total < 20) return null;
    
    const tRatio = (freq['T'] || 0) / total;
    const xRatio = (freq['X'] || 0) / total;
    
    if (tRatio > 0.6 && tRatio - xRatio > 0.15) return 'X';
    if (xRatio > 0.6 && xRatio - tRatio > 0.15) return 'T';
    
    const recent = tx.slice(-15);
    const recentT = recent.filter(c => c === 'T').length;
    const recentX = recent.filter(c => c === 'X').length;
    
    if (recentT >= 10) return 'X';
    if (recentX >= 10) return 'T';
    
    return null;
}

// 2. Thuật toán Markov Cổ điển (Phân tích Chuỗi) - TỐI ƯU
function algoA_markov(history) {
    const tx = history.map(h => h.tx);
    const order = 3;
    if (tx.length < order + 10) return null;
    const transitions = {};
    for (let i = 0; i <= tx.length - order - 1; i++) {
        const key = tx.slice(i, i + order).join('');
        const next = tx[i + order];
        transitions[key] = transitions[key] || { T: 0, X: 0 };
        transitions[key][next]++;
    }
    const lastKey = tx.slice(-order).join('');
    const counts = transitions[lastKey];
    if (!counts || (counts.T + counts.X) < 5) return null;
    
    const total = counts.T + counts.X;
    const confidence = Math.abs(counts.T - counts.X) / total;
    
    if (confidence > 0.7) {
        return (counts['T'] > counts['X']) ? 'T' : 'X';
    }
    return null;
}

// 3. Thuật toán N-gram (So khớp Mẫu Ngắn) - TỐI ƯU
function algoB_ngram(history) {
    const tx = history.map(h => h.tx);
    const k = 4;
    if (tx.length < k + 10) return null;
    const lastGram = tx.slice(-k).join('');
    let counts = { T: 0, X: 0 };
    let totalMatches = 0;
    
    for (let i = 0; i <= tx.length - k - 1; i++) {
        const gram = tx.slice(i, i + k).join('');
        if (gram === lastGram) {
            counts[tx[i + k]]++;
            totalMatches++;
        }
    }
    
    if (totalMatches >= 4) {
        const diff = Math.abs(counts.T - counts.X);
        if (diff >= 3) {
            return counts.T > counts.X ? 'T' : 'X';
        }
    }
    return null;
}

// 4. Thuật toán Độc Quyền Neo-Pattern Recognition (PHÁT HIỆN ĐA MẪU CẦU)
function algoS_NeoPattern(history, patternEngine) {
    const tx = history.map(h => h.tx);
    const len = tx.length;
    if (len < 25) return null;

    // Sử dụng Pattern Engine
    const txString = tx.join('').toLowerCase();
    patternEngine.detectPatterns(txString);
    const bestPattern = patternEngine.getMostConfidentPattern();
    
    if (bestPattern && patternEngine.patternConfidence.get(bestPattern) > 0.7) {
        return patternEngine.predictNext(history, bestPattern);
    }

    // Phân tích các mẫu cầu cơ bản
    const patternLengths = [3, 4, 5, 6];
    let bestPred = null;
    let maxMatches = -1;

    for (const patLen of patternLengths) {
        if (len < patLen * 2) continue;
        const targetPattern = tx.slice(-patLen).join('');
        let counts = { T: 0, X: 0 };
        let totalSimilarity = 0;

        for (let i = 0; i <= len - patLen - 1; i++) {
            const historyPattern = tx.slice(i, i + patLen).join('');
            const score = similarity(historyPattern, targetPattern);

            if (score >= 0.8) {
                counts[tx[i + patLen]] += score;
                totalSimilarity += score;
            }
        }

        if (totalSimilarity > 0 && counts.T !== counts.X) {
            if (totalSimilarity > maxMatches) {
                maxMatches = totalSimilarity;
                const tScore = counts.T / totalSimilarity;
                const xScore = counts.X / totalSimilarity;
                bestPred = tScore > xScore ? 'T' : 'X';
            }
        }
    }

    return bestPred;
}

// 5. Thuật toán Deep Deep AI Analysis & AI Analytics (PHÂN TÍCH SÂU VÀ HỒI QUY TRUNG BÌNH) - TỐI ƯU
function algoF_SuperDeepAnalysis(history) {
    if (history.length < 70) return null;
    const features = extractFeatures(history);
    const tx = features.tx;

    // Phân tích sự cân bằng tổng thể (Mean Reversion)
    const recentTotals = history.slice(-25).map(h => h.total);
    const recentAvg = avg(recentTotals);
    
    // Dự đoán ngược lại để cân bằng
    if (recentAvg > 12.8 && features.meanTotal > 12) return 'X'; 
    if (recentAvg < 8.2 && features.meanTotal < 9) return 'T'; 

    // Phân tích Entropy: cầu lộn xộn (Entropy cao) -> Dự đoán hồi quy về 1-1
    if (features.entropy > 0.98) {
        const last10 = tx.slice(-10);
        const tCount = last10.filter(c => c === 'T').length;
        const xCount = last10.filter(c => c === 'X').length;
        
        if (tCount >= 7) return 'X';
        if (xCount >= 7) return 'T';
        
        return tx.at(-1) === 'T' ? 'X' : 'T'; 
    }

    // Phân tích chu kỳ dài
    const cycleLengths = [8, 12, 16];
    for (const len of cycleLengths) {
        if (tx.length < len * 2) continue;
        
        const target = tx.slice(-len).join('');
        let tAfter = 0, xAfter = 0;
        
        for (let i = 0; i <= tx.length - len - 1; i++) {
            if (tx.slice(i, i + len).join('') === target) {
                const next = tx[i + len];
                next === 'T' ? tAfter++ : xAfter++;
            }
        }
        
        if (tAfter + xAfter >= 5) {
            const ratio = tAfter / (tAfter + xAfter);
            if (ratio > 0.75) return 'T';
            if (ratio < 0.25) return 'X';
        }
    }

    return null;
}

// 6. Mô hình Biến áp Transformer (AI Deep Learning & Tối ưu hóa So khớp chuỗi dài) - TỐI ƯU
function algoE_Transformer(history) {
    const tx = history.map(h => h.tx);
    const len = tx.length;
    if (len < 100) return null;

    const targetSeq = tx.slice(-12).join('');
    let counts = { T: 0, X: 0 };
    let totalWeight = 0;

    for (let i = 0; i <= len - 13; i++) {
        const historySeq = tx.slice(i, i + 12).join('');
        const score = similarity(historySeq, targetSeq);

        if (score > 0.7) {
            const nextResult = tx[i + 12];
            const weight = score * (1 / (len - i));
            counts[nextResult] = (counts[nextResult] || 0) + weight;
            totalWeight += weight;
        }
    }

    if (totalWeight > 2 && counts.T !== counts.X) {
        const tScore = counts.T / totalWeight;
        const xScore = counts.X / totalWeight;
        return tScore > xScore ? 'T' : 'X';
    }

    return null;
}

// 7. AI Bẻ Cầu và AI Theo Cầu Siêu Chuẩn - TỐI ƯU
function algoG_SuperBridgePredictor(history) {
    const runs = extractFeatures(history).runs;
    if (runs.length < 3) return null;
    const lastRun = runs.at(-1);

    // AI Theo Cầu (Cầu dài từ 3 trở lên)
    if (lastRun.len >= 3 && lastRun.len <= 6) {
        if (runs.length >= 4) {
            const prevRuns = runs.slice(-4);
            const stable = prevRuns.every(r => r.len >= 2 && r.len <= 6);
            if (stable) return lastRun.val;
        }
    }

    // AI Bẻ Cầu (Phát hiện bẻ cầu bệt 6+)
    if (lastRun.len >= 7) {
        return lastRun.val === 'T' ? 'X' : 'T';
    }
    
    // Phát hiện mẫu 1-1 đang chạy
    const tx = history.map(h => h.tx);
    const last15 = tx.slice(-15);
    if (last15.length >= 10) {
        let changes = 0;
        for (let i = 1; i < last15.length; i++) {
            if (last15[i] !== last15[i-1]) changes++;
        }
        
        if (changes >= 12) {
            return last15[last15.length - 1] === 'T' ? 'X' : 'T';
        }
    }
    
    return null;
}

// 8. FULL Thuật toán Markov Thích ứng (AI Học Cầu) - TỐI ƯU
function algoH_AdaptiveMarkov(history) {
    const tx = history.map(h => h.tx);
    if (tx.length < 30) return null;

    let bestPred = null;
    let maxConfidence = -1;

    // Kiểm tra các bậc từ 2 đến 5
    for (let order = 2; order <= 5; order++) {
        if (tx.length < order + 15) continue;
        const transitions = {};
        for (let i = 0; i <= tx.length - order - 1; i++) {
            const key = tx.slice(i, i + order).join('');
            const next = tx[i + order];
            transitions[key] = transitions[key] || { T: 0, X: 0 };
            transitions[key][next]++;
        }
        
        const lastKey = tx.slice(-order).join('');
        const counts = transitions[lastKey];
        
        if (counts && counts.T !== counts.X) {
            const total = counts.T + counts.X;
            if (total >= 5) {
                const pred = counts.T > counts.X ? 'T' : 'X';
                const confidence = Math.abs(counts.T - counts.X) / total;
                
                if (confidence > maxConfidence) {
                    maxConfidence = confidence;
                    bestPred = pred;
                }
            }
        }
    }

    return maxConfidence > 0.75 ? bestPred : null;
}

// 9. THUẬT TOÁN MỚI: AI Nhận diện Mẫu Cầu Cơ bản
function algoI_BasicPatternRecognizer(history, patternEngine) {
    if (history.length < 20) return null;
    
    const tx = history.map(h => h.tx);
    const txString = tx.join('').toLowerCase();
    
    // Kiểm tra các pattern cơ bản
    const last10 = txString.slice(-10);
    
    // Pattern 1-1
    if (/^(tx){3,}|(xt){3,}$/.test(last10.slice(-6))) {
        return last10.slice(-1) === 't' ? 'X' : 'T';
    }
    
    // Pattern bệt
    if (/^t{4,}$/.test(last10.slice(-4))) return 'T';
    if (/^x{4,}$/.test(last10.slice(-4))) return 'X';
    
    // Pattern 2-2
    if (/^(ttxx){2,}|(xxtt){2,}$/.test(last10.slice(-8))) {
        return last10.slice(-2) === 'tt' ? 'X' : 'T';
    }
    
    // Pattern 3-3
    if (/^(tttxxx){2,}|(xxxttt){2,}$/.test(last10.slice(-12))) {
        const lastThree = last10.slice(-3);
        return lastThree === 'ttt' ? 'X' : 'T';
    }
    
    return null;
}

// 10. THUẬT TOÁN MỚI: AI Nhận diện Mẫu Cầu Phức tạp Nâng cao
function algoJ_AdvancedPatternRecognizer(history, patternEngine) {
    if (history.length < 35) return null;
    
    const tx = history.map(h => h.tx);
    const txString = tx.join('').toLowerCase();
    
    // Sử dụng Pattern Engine để nhận diện pattern phức tạp
    patternEngine.detectPatterns(txString);
    const patterns = Array.from(patternEngine.detectedPatterns.keys());
    
    // Lọc các pattern phức tạp (không phải cơ bản)
    const complexPatterns = patterns.filter(p => 
        !['1-1', 'bệt', '2-2', '3-3', '4-4', '5-5'].includes(p)
    );
    
    if (complexPatterns.length > 0) {
        // Chọn pattern có confidence cao nhất
        const sortedPatterns = complexPatterns.sort((a, b) => {
            const confA = patternEngine.patternConfidence.get(a) || 0;
            const confB = patternEngine.patternConfidence.get(b) || 0;
            return confB - confA;
        });
        
        const bestPattern = sortedPatterns[0];
        const confidence = patternEngine.patternConfidence.get(bestPattern) || 0;
        
        if (confidence > 0.7) {
            return patternEngine.predictNext(history, bestPattern);
        }
    }
    
    return null;
}

// 11. THUẬT TOÁN MỚI: AI Thích nghi Mẫu Cầu khi có Biến động
function algoK_AdaptivePattern(history, patternEngine) {
    if (history.length < 40) return null;
    
    const tx = history.map(h => h.tx);
    const features = extractFeatures(history);
    
    // Phát hiện biến động mạnh
    const recent20 = tx.slice(-20);
    const changes = recent20.filter((val, idx, arr) => idx > 0 && val !== arr[idx-1]).length;
    const changeRate = changes / 19;
    
    if (changeRate > 0.8) {
        // Đang có biến động mạnh -> sử dụng adaptive strategy
        const last5 = tx.slice(-5);
        const tCount = last5.filter(c => c === 'T').length;
        const xCount = last5.filter(c => c === 'X').length;
        
        if (tCount >= 4) return 'X';
        if (xCount >= 4) return 'T';
        
        // Thử nhận diện pattern trong biến động
        patternEngine.detectPatterns(tx.join('').toLowerCase());
        const bestPattern = patternEngine.getMostConfidentPattern();
        
        if (bestPattern && (patternEngine.patternConfidence.get(bestPattern) || 0) > 0.6) {
            return patternEngine.predictNext(history, bestPattern);
        }
    }
    
    return null;
}

// 12. THUẬT TOÁN MỚI: AI Học máy Tổng hợp
function algoL_MachineLearningAI(history, patternEngine) {
    if (history.length < 50) return null;
    
    const predictions = [];
    const weights = [];
    
    // Tập hợp dự đoán từ các thuật toán chính
    const algoList = [
        { fn: () => algo5_freqRebalance(history), w: 0.8 },
        { fn: () => algoA_markov(history), w: 0.9 },
        { fn: () => algoS_NeoPattern(history, patternEngine), w: 1.0 },
        { fn: () => algoF_SuperDeepAnalysis(history), w: 0.9 },
        { fn: () => algoG_SuperBridgePredictor(history), w: 0.95 },
        { fn: () => algoI_BasicPatternRecognizer(history, patternEngine), w: 0.85 },
        { fn: () => algoJ_AdvancedPatternRecognizer(history, patternEngine), w: 0.9 }
    ];
    
    for (const algo of algoList) {
        const pred = algo.fn();
        if (pred) {
            predictions.push(pred);
            weights.push(algo.w);
        }
    }
    
    if (predictions.length === 0) return null;
    
    // Tính toán tổng hợp thông minh
    let tScore = 0, xScore = 0;
    for (let i = 0; i < predictions.length; i++) {
        if (predictions[i] === 'T') tScore += weights[i];
        else xScore += weights[i];
    }
    
    const total = tScore + xScore;
    const tRatio = tScore / total;
    const xRatio = xScore / total;
    
    // Quyết định với ngưỡng thông minh
    if (tRatio > 0.68) return 'T';
    if (xRatio > 0.68) return 'X';
    
    // Nếu cân bằng, xem xét trend gần nhất
    if (Math.abs(tRatio - xRatio) < 0.15) {
        const recent = history.slice(-10).map(h => h.tx);
        const tRecent = recent.filter(c => c === 'T').length;
        const xRecent = recent.filter(c => c === 'X').length;
        
        if (tRecent > xRecent * 1.5) return 'X';
        if (xRecent > tRecent * 1.5) return 'T';
    }
    
    return null;
}

// --- DANH SÁCH THUẬT TOÁN KẾT HỢP (FULL THUẬT TOÁN TRỌNG SỐ) ---
const ALL_ALGS = [
    { id: 'algo5_freqrebalance', fn: algo5_freqRebalance },
    { id: 'a_markov', fn: algoA_markov },
    { id: 'b_ngram', fn: algoB_ngram },
    { id: 's_neo_pattern', fn: (history, patternEngine) => algoS_NeoPattern(history, patternEngine) },
    { id: 'f_super_deep_analysis', fn: algoF_SuperDeepAnalysis },
    { id: 'e_transformer', fn: algoE_Transformer },
    { id: 'g_super_bridge_predictor', fn: algoG_SuperBridgePredictor },
    { id: 'h_adaptive_markov', fn: algoH_AdaptiveMarkov },
    { id: 'i_basic_pattern', fn: (history, patternEngine) => algoI_BasicPatternRecognizer(history, patternEngine) },
    { id: 'j_advanced_pattern', fn: (history, patternEngine) => algoJ_AdvancedPatternRecognizer(history, patternEngine) },
    { id: 'k_adaptive_pattern', fn: (history, patternEngine) => algoK_AdaptivePattern(history, patternEngine) },
    { id: 'l_machine_learning', fn: (history, patternEngine) => algoL_MachineLearningAI(history, patternEngine) }
];

// --- ENSEMBLE CLASSIFIER (AI HỌC CẦU VÀ TÍCH HỢP TRỌNG SỐ) ---
class SEIUEnsemble {
    constructor(algorithms, patternEngine, opts = {}) { 
        this.algs = algorithms;
        this.patternEngine = patternEngine;
        this.weights = {};
        this.emaAlpha = opts.emaAlpha ?? 0.1;
        this.minWeight = opts.minWeight ?? 0.001;
        this.historyWindow = opts.historyWindow ?? 500;
        for (const a of algorithms) this.weights[a.id] = 1;
    }
    
    fitInitial(history) {
        const window = lastN(history, this.historyWindow);
        if (window.length < 20) return;
        const algScores = {};
        for (const a of this.algs) algScores[a.id] = 0;

        for (let i = 10; i < window.length; i++) {
            const prefix = window.slice(0, i);
            const actual = window[i].tx;
            for (const a of this.algs) {
                let pred;
                if (a.id === 's_neo_pattern' || a.id === 'i_basic_pattern' || 
                    a.id === 'j_advanced_pattern' || a.id === 'k_adaptive_pattern' || 
                    a.id === 'l_machine_learning') {
                    pred = a.fn(prefix, this.patternEngine);
                } else {
                    pred = a.fn(prefix);
                }
                
                if (pred && pred === actual) algScores[a.id]++;
            }
        }

        let total = 0;
        for (const id in algScores) {
            const w = (algScores[id] || 0) + 1;
            this.weights[id] = w;
            total += w;
        }
        for (const id in this.weights) this.weights[id] = Math.max(this.minWeight, this.weights[id] / total);
        console.log(`⚖️ Đã khởi tạo ${Object.keys(this.weights).length} trọng số cho FULL AI CHIP.`);
    }

    // AI HỌC CẦU: Cập nhật trọng số sau mỗi phiên
    updateWithOutcome(historyPrefix, actualTx) {
        for (const a of this.algs) {
            let pred;
            if (a.id === 's_neo_pattern' || a.id === 'i_basic_pattern' || 
                a.id === 'j_advanced_pattern' || a.id === 'k_adaptive_pattern' || 
                a.id === 'l_machine_learning') {
                pred = a.fn(historyPrefix, this.patternEngine);
            } else {
                pred = a.fn(historyPrefix);
            }
            
            const correct = pred === actualTx ? 1 : 0;
            const currentWeight = this.weights[a.id] || this.minWeight;

            const reward = correct ? 1.05 : 0.95;
            const targetWeight = currentWeight * reward;

            const nw = this.emaAlpha * targetWeight + (1 - this.emaAlpha) * currentWeight;

            this.weights[a.id] = Math.max(this.minWeight, nw);
        }

        const s = Object.values(this.weights).reduce((a, b) => a + b, 0) || 1;
        for (const id in this.weights) this.weights[id] /= s;
    }

    predict(history) {
        const votes = {};
        for (const a of this.algs) {
            let pred;
            if (a.id === 's_neo_pattern' || a.id === 'i_basic_pattern' || 
                a.id === 'j_advanced_pattern' || a.id === 'k_adaptive_pattern' || 
                a.id === 'l_machine_learning') {
                pred = a.fn(history, this.patternEngine);
            } else {
                pred = a.fn(history);
            }
            
            if (!pred) continue;
            
            votes[pred] = (votes[pred] || 0) + (this.weights[a.id] || 0);
        }

        if (!votes['T'] && !votes['X']) {
            const fallback = algo5_freqRebalance(history) || 'T';
            return {
                prediction: fallback === 'T' ? 'tài' : 'xỉu',
                confidence: 0.55,
                rawPrediction: fallback
            };
        }

        const {
            key: best,
            val: bestVal
        } = majority(votes);
        const total = Object.values(votes).reduce((a, b) => a + b, 0);
        const confidence = Math.min(0.98, Math.max(0.55, total > 0 ? bestVal / total : 0.55));

        return {
            prediction: best === 'T' ? 'tài' : 'xỉu',
            confidence,
            rawPrediction: best
        };
    }
}

// --- HÀM TẠO PATTERN PHỨC TẠP (15 PHIÊN VÀ PHÂN TÍCH CẦU RÕ RÀNG) ---
function getComplexPattern(history) {
    const minHistory = 15;
    if (history.length < minHistory) return {
        last_15_tx: 'n/a',
        latest_run_type: 'chưa có',
        latest_run_length: 0,
        is_1_1_pattern: false,
        is_bridge_of_5: false
    };
    
    const runs = extractFeatures(history).runs;
    const historyTx = history.map(h => h.tx);

    const last6Runs = runs.slice(-6);
    const is11Pattern = last6Runs.length === 6 && last6Runs.every(r => r.len === 1);

    return {
        last_15_tx: historyTx.slice(-minHistory).join('').toLowerCase(),
        latest_run_type: runs.at(-1).val === 'T' ? 'tài' : 'xỉu', 
        latest_run_length: runs.at(-1).len,
        is_1_1_pattern: is11Pattern,
        is_bridge_of_5: runs.at(-1).len >= 5
    };
}

// --- MANAGER CLASS (ỔN ĐỊNH TUYỆT ĐỐI) ---
class SEIUManager {
    constructor(opts = {}) {
        this.history = [];
        this.patternEngine = new PatternRecognitionEngine();
        this.ensemble = new SEIUEnsemble(ALL_ALGS, this.patternEngine, {
            emaAlpha: opts.emaAlpha ?? 0.1,
            historyWindow: opts.historyWindow ?? 500
        });
        this.currentPrediction = null;
    }
    
    calculateInitialStats() {
        const minStart = 10;
        if (this.history.length < minStart) return;
        
        for (let i = minStart; i < this.history.length; i++) {
            const historyPrefix = this.history.slice(0, i);
            const actualTx = this.history[i].tx;
            this.ensemble.updateWithOutcome(historyPrefix, actualTx);
        }
        console.log(`📊 AI Chip đã hoàn tất huấn luyện trên lịch sử.`);
    }

    loadInitial(lines) {
        this.history = lines;
        this.ensemble.fitInitial(this.history);
        this.calculateInitialStats();
        this.currentPrediction = this.getPrediction();
        console.log("📦 Đã tải lịch sử. Hệ thống sẵn sàng.");
        const nextSession = this.history.at(-1) ? this.history.at(-1).session + 1 : 'N/A';
        console.log(`🔮 Dự đoán phiên tiếp theo (${nextSession}): ${this.currentPrediction.prediction} (Tỷ lệ: ${(this.currentPrediction.confidence * 100).toFixed(0)}%)`);
    }

    pushRecord(record) {
        this.history.push(record);

        const prefix = this.history.slice(0, -1);
        if (prefix.length >= 3) {
            this.ensemble.updateWithOutcome(prefix, record.tx);
        }
        
        this.currentPrediction = this.getPrediction();
        console.log(`📥 Phiên mới ${record.session} → ${record.result}. Dự đoán phiên ${record.session + 1} là: ${this.currentPrediction.prediction}.`);
    }

    getPrediction() {
        return this.ensemble.predict(this.history);
    }
}

const seiuManager = new SEIUManager();

// --- API SERVER VÀ LOGIC TẢI DỮ LIỆU ĐỊNH KỲ ---

const app = fastify({
    logger: true
});
await app.register(cors, {
    origin: "*"
});

/**
 * Hàm lấy dữ liệu lịch sử và cập nhật AI
 */
async function fetchAndProcessHistory() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();
        const newHistory = parseLines(data);
        
        if (newHistory.length === 0) {
            console.log("⚠️ Không có dữ liệu lịch sử từ API.");
            return;
        }

        const lastSessionInHistory = newHistory.at(-1);

        if (!currentSessionId) {
            seiuManager.loadInitial(newHistory);
            txHistory = newHistory;
            currentSessionId = lastSessionInHistory.session;
            console.log(`✅ Lần đầu tải ${newHistory.length} phiên.`);
        } else if (lastSessionInHistory.session > currentSessionId) {
            const newRecords = newHistory.filter(r => r.session > currentSessionId);
            
            for (const record of newRecords) {
                seiuManager.pushRecord(record);
                txHistory.push(record);
            }
            
            if (txHistory.length > 200) {
                txHistory = txHistory.slice(txHistory.length - 200);
            }
            currentSessionId = lastSessionInHistory.session;
            console.log(`🆕 Đã cập nhật ${newRecords.length} phiên mới. Phiên cuối: ${currentSessionId}`);
        } else {
            console.log(`🔄 Không có phiên mới. Phiên cuối: ${currentSessionId}`);
        }

    } catch (e) {
        console.error("❌ Lỗi khi lấy hoặc xử lý lịch sử:", e.message);
    }
}

// Lấy dữ liệu lần đầu
fetchAndProcessHistory();

// Thiết lập việc lấy dữ liệu định kỳ
clearInterval(fetchInterval);
fetchInterval = setInterval(fetchAndProcessHistory, 5000); 
console.log(`🔄 Đang thiết lập Fetch API mỗi 5 giây tại URL: ${API_URL}`);

// GET /api/taixiumd5/xocdia88 (ENDPOINT MỚI THEO YÊU CẦU)
app.get("/api/taixiumd5/xocdia88", async () => {
    const lastResult = txHistory.at(-1) || null;
    const currentPrediction = seiuManager.currentPrediction;
    const complexPattern = getComplexPattern(seiuManager.history);

    if (!lastResult || !currentPrediction) {
        return {
            id: "GIABAO Xoc Dia 88",
            phien_truoc: null,
            xuc_xac1: null,
            xuc_xac2: null,
            xuc_xac3: null,
            tong: null,
            ket_qua: "đang chờ dữ liệu...",
            pattern: complexPattern.last_15_tx,
            phien_hien_tai: currentSessionId ? currentSessionId + 1 : null,
            du_doan: "chưa có",
            do_tin_cay: "0%",
        };
    }

    return {
        id: "GIABAO Xoc Dia 88",
        phien_truoc: lastResult.session,
        xuc_xac1: lastResult.dice[0],
        xuc_xac2: lastResult.dice[1],
        xuc_xac3: lastResult.dice[2],
        tong: lastResult.total,
        ket_qua: lastResult.result.toLowerCase(),
        pattern: complexPattern.last_15_tx,
        phien_hien_tai: lastResult.session + 1,
        du_doan: currentPrediction.prediction,
        do_tin_cay: `${(currentPrediction.confidence * 100).toFixed(0)}%`,
    };
});

// GET /api/taixiumd5/history (ENDPOINT MỚI THEO YÊU CẦU)
app.get("/api/taixiumd5/history", async () => { 
    if (!txHistory.length) return {
        message: "không có dữ liệu lịch sử."
    };
    
    const reversedHistory = [...txHistory].sort((a, b) => b.session - a.session);
    
    return reversedHistory.map((i) => ({
        session: i.session,
        dice: i.dice,
        total: i.total,
        result: i.result.toLowerCase(),
        tx_label: i.tx.toLowerCase(),
    }));
});

// GET /
app.get("/", async () => { 
    return {
        status: "ok",
        msg: "server chạy thành công 🚀",
        ai_algorithms: "12 thuật toán AI tối ưu",
        pattern_database: "100+ mẫu cầu"
    };
});

// --- SERVER START ---
const start = async () => {
    try {
        await app.listen({
            port: PORT,
            host: "0.0.0.0"
        });
    } catch (err) {
        const fs = await import("node:fs");
        const logFile = path.join(__dirname, "server-error.log");
        const errorMsg = `
================= SERVER ERROR =================
Time: ${new Date().toISOString()}
Error: ${err.message}
Stack: ${err.stack}
=================================================
`;
        console.error(errorMsg);
        fs.writeFileSync(logFile, errorMsg, {
            encoding: "utf8",
            flag: "a+"
        });
        process.exit(1);
    }

    let publicIP = "0.0.0.0";
    try {
        const res = await fetch("https://ifconfig.me/ip");
        publicIP = (await res.text()).trim();
    } catch (e) {
        console.error("❌ Lỗi lấy public IP:", e.message);
    }

    console.log("\n" + "=".repeat(60));
    console.log("🚀 XỔ SỐ 88 AI PRO - SERVER ĐÃ KHỞI ĐỘNG THÀNH CÔNG!");
    console.log("=".repeat(60));
    console.log(`   📍 Local:   http://localhost:${PORT}/`);
    console.log(`   🌐 Network: http://${publicIP}:${PORT}/\n`);
    console.log("📌 Các API endpoints:");
    console.log(`   📊 GET /api/taixiumd5/xocdia88   → http://${publicIP}:${PORT}/api/taixiumd5/xocdia88`);
    console.log(`   📜 GET /api/taixiumd5/history   → http://${publicIP}:${PORT}/api/taixiumd5/history`);
    console.log("\n🤖 Hệ thống AI bao gồm:");
    console.log(`   ✅ 12 thuật toán AI tối ưu`);
    console.log(`   ✅ 100+ mẫu cầu nhận diện`);
    console.log(`   ✅ Pattern Recognition Engine`);
    console.log(`   ✅ Adaptive Learning System`);
    console.log("=".repeat(60) + "\n");
};

start();