export default async function handler(req, res) {
    try {
        const options = { timeZone: 'Asia/Kolkata' };
        const now = new Date(new Date().toLocaleString("en-US", options));
        const dd = String(now.getDate()).padStart(2, '0');
        const yyyy = now.getFullYear();
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        const monthName = monthNames[now.getMonth()];
        
        const dateFormats = [
            `${now.getDate()} ${monthName} ${yyyy}`,  
            `${dd} ${monthName} ${yyyy}`
        ];

        const targetUrl = 'https://sattafastking.in/';
        const response = await fetch(targetUrl);
        const html = await response.text();

        let isTodayUpdated = false;
        for (let format of dateFormats) {
            if (new RegExp(format, "i").test(html)) {
                isTodayUpdated = true;
                break;
            }
        }

        if (!isTodayUpdated) {
            return res.status(200).json({ message: "वेबसाइट पर अभी आज की डेट का अपडेट नहीं आया है।" });
        }

        const dbUrl = 'https://faridabasgames-default-rtdb.firebaseio.com/live_results/';
        const marketMap = { 'GALI': 'GALI', 'DISAWAR': 'DESAVAR', 'FARIDABAD': 'FARIDABAD', 'GHAZIABAD': 'GAZIABAD' };
        const stopWords = ['DISAWAR', 'FARIDABAD', 'GHAZIABAD', 'GALI', 'MUMBAI', 'INDIA', 'DELHI'];
        let updatedData = {};

        let pureText = html.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/gi, " ");
        let tokens = pureText.split(/\s+/).filter(t => t.trim() !== "");

        for (let webMarket in marketMap) {
            let dbMarket = marketMap[webMarket];
            let idx = tokens.findIndex(t => t.toUpperCase() === webMarket.toUpperCase());
            
            if (idx !== -1) {
                let nums = [];
                for (let i = idx + 1; i < idx + 20 && i < tokens.length; i++) {
                    let word = tokens[i].toUpperCase();
                    if (stopWords.includes(word) && word !== webMarket.toUpperCase()) break;
                    if (/^\d{2}$/.test(word)) { nums.push(word); }
                }

                if (nums.length >= 2) {
                    let todayResult = nums[1];
                    updatedData[dbMarket] = todayResult;

                    await fetch(`${dbUrl}${dbMarket}.json`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ number: todayResult, time: Date.now() })
                    });
                }
            }
        }

        return res.status(200).json({ message: "सफलतापूर्वक अपडेट!", fetched_results: updatedData });

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }

}
