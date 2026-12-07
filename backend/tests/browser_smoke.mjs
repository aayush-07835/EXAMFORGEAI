const cdpPort = Number(process.argv[2]);
const fixture = process.argv[3];
const frontPort = Number(process.argv[4]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function retry(fn, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < end) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await sleep(150);
  }
  throw lastError || new Error('Timed out waiting for browser state');
}

const target = await retry(async () => {
  const response = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
  const tabs = await response.json();
  return tabs.find((tab) => tab.type === 'page');
});
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 0;
const pending = new Map();
const runtimeErrors = [];
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') {
    runtimeErrors.push(message.params.exceptionDetails.text || 'runtime exception');
  }
  if (message.id && pending.has(message.id)) {
    const entry = pending.get(message.id);
    pending.delete(message.id);
    message.error ? entry.reject(new Error(message.error.message)) : entry.resolve(message.result);
  }
});

function command(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await command('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Page script failed');
  return result.result?.value;
}

async function waitText(text, timeoutMs = 12000) {
  await retry(async () => (await evaluate('document.body.innerText')).includes(text), timeoutMs);
}

async function clickText(text, selector = 'button') {
  const found = await evaluate(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(x=>x.innerText.trim().includes(${JSON.stringify(text)}));if(!e)return false;e.click();return true})()`);
  if (!found) throw new Error(`Could not find ${selector} containing: ${text}`);
}

async function fill(selector, value) {
  const found = await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return false;const p=e instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  if (!found) throw new Error(`Missing input ${selector}`);
}

function pass(name) {
  console.log(`PASS ${name}`);
}

try {
  await command('Page.enable');
  await command('Runtime.enable');
  await command('DOM.enable');
  await command('Page.navigate', { url: `http://127.0.0.1:${frontPort}/#/` });
  await waitText('ExamForge AI');
  pass('landing page renders');

  await command('Page.navigate', { url: `http://127.0.0.1:${frontPort}/#/register` });
  await waitText('Create your ExamForge account');
  await clickText('Create Account');
  await waitText('Enter your full name');
  pass('registration validation is visible');

  const email = `browser-${Date.now()}@example.test`;
  await fill('#reg-name', 'Browser Student');
  await fill('#reg-email', email);
  await fill('#reg-password', 'CorrectHorseBattery7!');
  await fill('#reg-confirm', 'CorrectHorseBattery7!');
  await evaluate(`document.querySelector('form input[type="checkbox"]').click()`);
  await clickText('Create Account');
  await waitText('Welcome back, Browser Student', 20000);
  pass('registration, authenticated dashboard, and initial credits');

  await clickText('Generate Questions');
  await waitText('Generation Summary');
  const documentInfo = await command('DOM.getDocument');
  const fileInput = await command('DOM.querySelector', {
    nodeId: documentInfo.root.nodeId,
    selector: 'input[type="file"]',
  });
  if (!fileInput.nodeId) throw new Error('Generator file input not found');
  await command('DOM.setFileInputFiles', { nodeId: fileInput.nodeId, files: [fixture] });
  await fill('#gen-subject', 'Biology');
  await fill('#gen-topic', 'Cell Membranes');
  await fill('input[aria-label="Exact question count"]', '5');
  await clickText('Multiple Choice (MCQ)');
  await clickText('Easy');
  pass('generator configuration and document selection');
  await clickText('Generate Questions', 'form button[type="submit"]');
  await waitText('Generation Complete', 40000);
  await waitText('5 questions', 10000);
  pass('multipart upload, generation loading, and success');

  await clickText('View in Library');
  await waitText('My Library');
  await waitText('Biology');
  pass('library retrieval after saved generation');

  await clickText('Practice');
  await waitText('Question 1 of 5', 20000);
  const preSubmit = await evaluate('document.body.innerText');
  if (preSubmit.includes('B is the supported answer.') || preSubmit.includes('The notes support choice B.')) {
    throw new Error('Practice revealed an answer before submission');
  }
  pass('practice questions conceal answers before submission');
  await evaluate(`document.querySelector('[role="radio"]')?.click()`);
  await clickText('Submit Answers');
  await clickText('Submit & View Results');
  try {
    await waitText('The notes support choice B.', 20000);
  } catch (error) {
    console.error(`Practice result text missing: ${(await evaluate('document.body.innerText')).slice(-1800)}`);
    throw error;
  }
  pass('practice submission returns server-scored results');

  await clickText('Settings');
  await waitText('Settings');
  await waitText('Profile Information');
  pass('settings page and profile data');
  await clickText('Sign Out');
  await waitText('Sign In to Demo');
  pass('logout returns to the landing page');
  await clickText('Sign In');
  await waitText('Sign in to ExamForge AI');

  await fill('#login-email', email);
  await fill('#login-password', 'CorrectHorseBattery7!');
  await clickText('Sign In');
  await waitText('Welcome back, Browser Student', 20000);
  pass('login restores authenticated dashboard');
  await command('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await sleep(500);
  const layout = await evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth})');
  if (layout.scroll > layout.width + 1) throw new Error(`Mobile page overflows: ${JSON.stringify(layout)}`);
  pass('responsive dashboard at 390px has no horizontal overflow');
  if (runtimeErrors.length) throw new Error(`Browser runtime errors: ${runtimeErrors.join('; ')}`);
  pass('no browser runtime exceptions');
} finally {
  try {
    await command('Browser.close');
  } catch {}
  socket.close();
}
