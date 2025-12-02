chrome.commands.onCommand.addListener((command) => {
    if (command === 'toggle-focus') {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs.length > 0) {
                // Broadcast to all frames by dispatching a custom event
                chrome.scripting.executeScript({
                    target: { tabId: tabs[0].id, allFrames: true },
                    func: () => {
                        document.dispatchEvent(new CustomEvent('micro-focus-toggle'));
                    }
                });
            }
        });
    }
});
