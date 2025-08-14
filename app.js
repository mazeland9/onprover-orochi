import puppeteer from 'puppeteer';
import dotenv from 'dotenv';

dotenv.config();

const startBrowser = async (accessToken) => {
    const browser = await puppeteer.launch({
        headless: true,
        args: [
            '--disable-web-security',
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu'
        ]
    });

    try {
        const page = await browser.newPage();

        await page.setCookie({
            name: 'accessToken',
            value: accessToken,
            domain: 'onprover.orochi.network',
        });

        await new Promise(resolve => setTimeout(resolve, 2000));

        await page.goto('https://onprover.orochi.network/', { waitUntil: 'networkidle2' });

        console.log("Page loaded, clicking button...");
        await new Promise(resolve => setTimeout(resolve, 3000));

        const buttonSelector = '#root > div > div > div > main > div > div > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > button';
        await page.waitForSelector(buttonSelector);
        await page.click(buttonSelector);

        await new Promise(resolve => setTimeout(resolve, 5000));
        console.log("Button clicked, entering proof loop...");

        const proofSelector = '#root > div > div > div > main > div > div > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div > div:nth-child(3) > p:nth-child(1)';
        const earnedSelector = '#root > div > div > div > main > div > div > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div > div:nth-child(1) > p:nth-child(1) > span:nth-child(1)';

        let round = 0;
        const maxRounds = 3;
        let startTime = Date.now();

        while (round < maxRounds) {
            const proofNumberText = await page.$eval(proofSelector, el => el.textContent);
            const earnedText = await page.$eval(earnedSelector, el => el.textContent);

            const loggingTime = new Date().toISOString();
            console.log(`Proof Number: ${proofNumberText}, On Earned: ${earnedText}, Time: ${loggingTime}`);

            const proofNumber = parseInt(proofNumberText);
            if (proofNumber === 14) {
                console.log("Waiting for proof number to reset to 0...");
                while (true) {
                    const tempText = await page.$eval(proofSelector, el => el.textContent);
                    const temp = parseInt(tempText);
                    if (temp === 0) {
                        console.log("Proof reset detected, continuing...");
                        break;
                    }
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

                round++;
                const elapsed = (Date.now() - startTime) / 1000;
                console.log(`Round ${round} done in ${elapsed} seconds.`);
                startTime = Date.now();
            }

            await new Promise(resolve => setTimeout(resolve, 1500));
        }
    } catch (error) {
        console.error('Error during Puppeteer operations:', error);
    } finally {
        await browser.close();
        console.log("Browser closed.");
    }
};

const main = async () => {
    while (true) {
        try {
            const accessToken = process.env.access_token;
            if (!accessToken) {
                console.error('Access token not found in .env file.');
                process.exit(1);
            }

            await startBrowser(accessToken);
            await new Promise(resolve => setTimeout(resolve, 60000)); // wait 1 min before restarting
        } catch (error) {
            console.error('Error starting browser:', error);
        }
    }
};

main();
