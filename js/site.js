// Copy the email address. Claims success only when the clipboard write resolved.
(() => {
  const button = document.getElementById('copy-email');
  const status = document.getElementById('copy-status');
  const link = document.querySelector('.contact-email a');
  if (!button || !status || !link) return;

  const address = 'dyh003@ucsd.edu';
  const label = button.textContent;
  let timer;
  button.hidden = false;

  const report = (text, message) => {
    clearTimeout(timer);
    button.textContent = text;
    status.textContent = message;
    timer = setTimeout(() => { button.textContent = label; status.textContent = ''; }, 6000);
  };

  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address);
    } catch {
      getSelection().selectAllChildren(link);
      report('Not copied. Address selected.', `Your browser blocked the copy, so ${address} is selected for you to copy.`);
      return;
    }
    report('Copied', `${address} is on your clipboard.`);
  });
})();
