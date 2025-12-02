document.getElementById('toggleBtn').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (tab) {
        try {
            // Broadcast to all frames
            await chrome.scripting.executeScript({
                target: { tabId: tab.id, allFrames: true },
                func: () => {
                    document.dispatchEvent(new CustomEvent('micro-focus-toggle'));
                }
            });
            window.close();
        } catch (e) {
            document.body.innerHTML += '<p style="color:red; font-size:12px;">Cannot focus on this page.</p>';
        }
    }
});
