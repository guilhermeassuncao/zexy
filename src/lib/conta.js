import { gamePattern, platformOf } from './lojas.js';

/** As páginas com a vitrine, fora a inicial. Depois do login, quem tocou em Seguir volta para a mesma lista, com os filtros. */
export const listPath = /^\/(?:promocoes|catalogo|listas|guias\/jogos-switch-ate-50-reais)\//;

export async function startAccount(url, key, botName) {
  const followIntentKey = 'zexy-seguir-apos-login';
  const parameters = new URLSearchParams(location.search);
  const oauthReturn = parameters.has('code');
  const authError = parameters.get('error_code') ?? parameters.get('error');
  let followAfterLogin;
  let returnToGuide = false;
  let returnToAccount = false;
  try {
    if (oauthReturn) {
      const intent = JSON.parse(sessionStorage.getItem(followIntentKey) || 'null');
      if (gamePattern.test(intent?.slug || '')) followAfterLogin = intent;
      returnToGuide = intent?.guide === true;
      returnToAccount = intent?.account === true;
    }
    sessionStorage.removeItem(followIntentKey);
  } catch { /* O login continua se o navegador bloquear o armazenamento. */ }
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(url, key, { auth: { flowType: 'pkce' } });
  const find = id => document.getElementById(id);
  const button = find('account');
  const dialog = find('account-dialog');
  const label = button?.querySelector('span');
  const info = find('account-info');
  const title = find('account-title');
  const signin = find('signin');
  const status = find('account-status');
  const guide = find('alerts-guide');
  const dashboard = find('account-dashboard');
  const detailButton = find('game-follow');
  const gameSlug = detailButton?.dataset.slug;
  const lists = gameSlug ? detailList(detailButton, find, openAccount, botName)
    : window.zexyLists;
  const watchStatus = find('watch-telegram-status');
  const watchSettings = find('watch-telegram-settings');
  const telegram = telegramSettings(client, find, botName, updateTelegramStatus);
  if (watchSettings) watchSettings.onclick = () => {
    if (user) location.assign('/minha-conta/#telegram');
    else openAccount();
  };
  const table = () => client.from('listas_jogos');
  let requestedSlug;
  let finishLogin = oauthReturn;
  let user, generation = 0, queue = Promise.resolve();

  function showLoginError(expired = false) {
    const recovery = find('login-recovery');
    if (!recovery) return;
    finishLogin = false;
    followAfterLogin = undefined;
    find('login-recovery-message').textContent = expired
      ? 'A tentativa de entrar com Google expirou. Inicie o login novamente.'
      : 'Não foi possível concluir o login com Google. Tente entrar novamente.';
    recovery.hidden = false;
    find('login-retry').onclick = () => user ? location.assign('/minha-conta/') : openAccount();
    const current = new URL(location.href);
    for (const name of ['error', 'error_code', 'error_description', 'code']) current.searchParams.delete(name);
    history.replaceState(history.state, '', current);
  }
  if (authError) showLoginError(authError === 'bad_oauth_state' || authError === 'flow_state_expired');

  function firstVisit(id) {
    try { return localStorage.getItem('zexy-guia-avisos-' + id) !== '1'; }
    catch { return true; }
  }

  function updateTelegramStatus(state) {
    lists?.setTelegramState?.(state);
    if (!watchStatus) return;
    const messages = {
      guest: 'Entre com Google e conecte o Telegram para receber os avisos dos jogos que você segue.',
      checking: 'Conferindo se seu Telegram está conectado.',
      unlinked: 'Conecte seu Telegram para receber mensagens privadas quando os jogos que você segue entrarem em promoção.',
      linking: 'Toque em Iniciar no bot do Zexy para concluir a conexão.',
      connected: `Avisos ativados. O @${botName} envia uma mensagem privada no seu Telegram por promoção de cada jogo seguido.`,
      error: 'Não foi possível confirmar se seu Telegram está conectado.',
    };
    watchStatus.textContent = messages[state];
    showTelegramAction(watchSettings, state);
  }

  async function afterFollow() {
    const rev = generation;
    const state = await telegram?.refresh();
    if (rev !== generation) return;
    if (state === 'connected') {
      lists.notify('Jogo seguido. Os avisos serão enviados no seu Telegram.');
    } else {
      lists.notify(!telegram ? 'Jogo seguido.' : dashboard ? 'Jogo seguido. Conecte o Telegram no topo desta página para receber os avisos.'
        : 'Jogo seguido. Ative os avisos do Telegram em Minha conta.');
    }
  }
  function task(operation) {
    const rev = generation;
    const id = user?.id;
    queue = queue.then(async () => {
      if (rev !== generation || !id) return false;
      const { error } = await operation(id);
      if (error) throw error;
      return rev === generation;
    }).catch(error => {
      if (rev === generation && error?.message?.startsWith('Limite de 300')) {
        lists?.notify('Você já segue 300 jogos, o máximo por conta. Deixe de seguir um para incluir outro.');
      } else if (rev === generation) {
        status.textContent = 'Falha ao sincronizar. Confira sua conexão e abra a conta novamente.';
        lists?.notify('A lista não foi sincronizada. Confira sua conexão.');
      }
      return false;
    });
    return queue;
  }
  function change(lista, jogo, add) {
    return task(id => add ? table().upsert({user_id:id, lista, jogo}, {ignoreDuplicates:true})
      : table().delete().eq('user_id',id).eq('lista',lista).eq('jogo',jogo));
  }
  function sync() {
    const rev = generation;
    task(async id => {
      let rows = [];
      for (let start=0;;start+=500) {
        const query = table().select('lista,jogo').eq('user_id',id).eq('lista','seguindo');
        if (gameSlug) query.eq('jogo',gameSlug);
        const { data, error } = await query.order('lista').order('jogo').range(start,start+499);
        if (error) throw error;
        rows.push(...data);
        if (data.length<500) break;
      }
      if (rev === generation) {
        lists?.setAccount({ id, change, afterFollow }, rows);
        status.textContent = dashboard ? '' : 'Listas sincronizadas.';
      }
      return {};
    });
  }
  function show(next = null) {
    if (user !== undefined && next?.id === user?.id) return;
    generation++;
    user = next;
    if (button) {
      button.hidden = false;
      label.textContent = next ? 'Minha conta' : 'Entrar';
      button.setAttribute('aria-label',next ? 'Minha conta' : 'Entrar');
      if (next) button.removeAttribute('aria-haspopup');
      else button.setAttribute('aria-haspopup','dialog');
    }
    signin.hidden = !!next;
    find('logout').hidden = Boolean(guide) || !next;
    status.textContent = next && !guide ? 'Sincronizando…' : '';
    info.textContent = guide ? (next ? '' : 'Entre com Google para conectar o Telegram à sua conta do Zexy.')
      : next ? next.email || 'Conta conectada' : 'Entre para acessar sua lista de jogos seguidos.';
    lists?.setAccount(next ? {id:next.id, change, afterFollow} : null, [], Boolean(next));
    telegram?.setUser(next?.id);
    if (!next) return;
    if (dashboard && telegram && location.hash === '#telegram') find('telegram').scrollIntoView();
    if (guide) {
      try { localStorage.setItem('zexy-guia-avisos-' + next.id, '1'); }
      catch { /* O guia continua acessível sem armazenamento. */ }
      return;
    }
    const showGuide = finishLogin && telegram && (returnToGuide || firstVisit(next.id));
    const showAccount = finishLogin && returnToAccount;
    finishLogin = false;
    const intent = followAfterLogin;
    followAfterLogin = undefined;
    if (!intent) {
      if (showGuide) location.replace('/como-funciona/');
      else if (showAccount) location.replace('/minha-conta/');
      else sync();
      return;
    }
    change('seguindo', intent.slug, true).then(saved => {
      if (user?.id !== next.id) return;
      if (showGuide) location.replace(saved ? `/como-funciona/?jogo=${intent.slug}` : '/como-funciona/');
      else if (saved && intent.detail === true) location.replace(`/jogos/${intent.slug}/`);
      else if (saved && listPath.test(intent.list ?? '')) location.replace(intent.list);
      else if (showAccount) location.replace('/minha-conta/');
      else {
        sync();
        if (saved) afterFollow();
      }
    });
  }
  function openAccount(slug, gameTitle) {
    if (user) {
      location.assign(gameSlug ? `/minha-conta/?jogo=${gameSlug}#telegram` : '/minha-conta/');
      return;
    }
    requestedSlug = slug;
    title.textContent = slug ? 'Entre para seguir este jogo' : 'Entre no Zexy Games';
    const game = gameTitle || find('game-title')?.textContent.trim();
    info.textContent = slug && game
      ? `${game} · ${platformOf(slug)}. Entre com Google para seguir. Depois, conecte o Telegram para receber um aviso privado por promoção.`
      : 'Entre com Google para seguir jogos. Conecte o Telegram para receber um aviso privado por promoção.';
    // Em Minha conta, o login já está na própria página.
    if (!dashboard && !dialog.open) dialog.showModal();
    signin.focus();
  }
  if (lists) lists.requestLogin = openAccount;
  if (button) button.onclick = () => openAccount();
  signin.onclick = async () => {
    try {
      if (requestedSlug) sessionStorage.setItem(followIntentKey, JSON.stringify({slug: requestedSlug, detail: Boolean(gameSlug), account: Boolean(dashboard),
        ...(listPath.test(location.pathname) && {list: location.pathname + location.search})}));
      else if (guide) sessionStorage.setItem(followIntentKey, JSON.stringify({guide: true}));
      else sessionStorage.setItem(followIntentKey, JSON.stringify({account: true}));
    } catch { /* O login continua sem retomar a ação se o armazenamento estiver bloqueado. */ }
    const {error} = await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin + '/'}});
    if (error) status.textContent = 'Não foi possível iniciar o login com Google.';
  };
  find('logout').onclick = async () => {
    await queue;
    const {error} = await client.auth.signOut({scope:'local'});
    if (error) status.textContent = 'Não foi possível encerrar a sessão.';
    else if (!guide && !dashboard) dialog.close();
  };
  window.addEventListener('focus', () => {
    if (user && !guide) sync();
    telegram?.refresh();
  });
  client.auth.onAuthStateChange((event,session) => {
    if (event === 'INITIAL_SESSION' && finishLogin && !session?.user) showLoginError();
    if (['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event)) show(session?.user);
  });
}

function showTelegramAction(button, state) {
  const labels = {
    guest: 'Entrar com Google',
    unlinked: 'Conectar meu Telegram',
    linking: 'Concluir conexão',
    connected: 'Gerenciar Telegram',
    error: 'Verificar conexão',
  };
  button.hidden = !labels[state];
  if (!button.hidden) button.textContent = labels[state];
}

function detailList(button, find, openAccount, botName) {
  const panel = find('game-follow-panel');
  const title = find('game-follow-title').querySelector('span');
  const status = find('game-follow-status');
  const settings = find('game-alert-settings');
  const label = button.querySelector('span');
  let account;
  let telegramState = 'guest';
  let following = false;
  let changing = false;
  let loading = false;

  function render() {
    const active = following && telegramState === 'connected';
    panel.dataset.following = String(following);
    panel.dataset.alerts = active ? 'active' : '';
    title.textContent = active ? 'Avisos ativos no Telegram' : 'Alertas no Telegram';
    label.textContent = following ? 'Deixar de seguir' : 'Seguir jogo';
    if (loading) status.textContent = 'Conferindo se você já segue este jogo.';
    else if (!following && !account) status.textContent = 'Siga o jogo para receber avisos de promoção.';
    else if (!following) status.textContent = telegramState === 'connected'
      ? 'Siga este jogo para receber avisos de promoção no seu Telegram.'
      : 'Siga o jogo e conecte o Telegram para ativar os avisos.';
    else if (active) status.textContent = `Um aviso por oferta na conversa com @${botName}.`;
    else if (telegramState === 'checking') status.textContent = 'Verificando a conexão.';
    else if (telegramState === 'linking') status.textContent = 'Toque em Iniciar no bot do Zexy para ativar.';
    else if (telegramState === 'error') status.textContent = 'Verifique a conexão para confirmar os avisos.';
    else status.textContent = 'Jogo seguido. Conecte o Telegram para ativar.';
    showTelegramAction(settings, following ? telegramState : 'checking');
  }

  settings.onclick = () => openAccount();
  button.onclick = async () => {
    if (!account) {
      openAccount(button.dataset.slug);
      return;
    }
    changing = button.disabled = true;
    const add = !following;
    if (await account.change('seguindo', button.dataset.slug, add)) {
      following = add;
      render();
    }
    changing = button.disabled = false;
  };
  return {
    notify(message) {
      status.textContent = message;
      if (!changing) button.disabled = false;
    },
    setAccount(user, entries, checking = false) {
      account = user;
      loading = checking;
      following = entries.some(entry => entry.lista === 'seguindo' && entry.jogo === button.dataset.slug);
      panel.hidden = false;
      button.disabled = loading || changing;
      render();
    },
    setTelegramState(state) {
      telegramState = state;
      render();
    },
  };
}

function telegramSettings(client, find, botName, onStateChange) {
  if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(botName || '')) return;
  const section = find('telegram');
  const connect = find('telegram-connect');
  const open = find('telegram-open');
  const check = find('telegram-check');
  const disconnect = find('telegram-disconnect');
  const status = find('telegram-status');
  let userId;
  let revision = 0;
  let pending = false;
  let state = 'guest';

  function render(next) {
    state = section.dataset.state = next;
    connect.hidden = !['unlinked','linking'].includes(state);
    connect.textContent = state === 'linking' ? 'Gerar novo link' : 'Conectar meu Telegram';
    open.hidden = state !== 'linking';
    check.hidden = !['linking','error'].includes(state);
    disconnect.hidden = state !== 'connected';
    if (state === 'connected') open.removeAttribute('href');
    const messages = {
      guest: '',
      checking: 'Conferindo a conexão com o Telegram.',
      unlinked: 'Conecte seu Telegram para receber uma mensagem privada do bot do Zexy quando um jogo que você segue estiver em promoção.',
      linking: `Abra o @${botName}, toque em Iniciar no Telegram e volte aqui para verificar a conexão.`,
      connected: `Telegram conectado. Os avisos chegam na conversa privada com o @${botName}, uma vez por promoção de cada jogo seguido.`,
      error: 'Não foi possível confirmar a conexão. Tente verificar novamente.',
    };
    status.textContent = messages[state];
    onStateChange(state);
    return state;
  }

  async function refresh() {
    if (!userId || pending) return state;
    const request = ++revision;
    const { data, error } = await client.rpc('telegram_conectado');
    if (request !== revision) return state;
    if (error) return render('error');
    if (data) return render('connected');
    return render(open.hasAttribute('href') ? 'linking' : 'unlinked');
  }

  async function update(action) {
    if (!userId || pending) return;
    const request = ++revision;
    pending = connect.disabled = disconnect.disabled = true;
    const { data, error } = await client.rpc(action);
    if (request !== revision) return;
    pending = connect.disabled = disconnect.disabled = false;
    if (error) {
      status.textContent = 'Não foi possível atualizar a conexão com o Telegram.';
      return;
    }
    if (data && action === 'telegram_iniciar') {
      open.href = `https://t.me/${botName}?start=${encodeURIComponent(data)}`;
      open.textContent = `Abrir @${botName} no Telegram`;
      render('linking');
      open.focus();
    } else {
      open.removeAttribute('href');
      await refresh();
    }
  }

  connect.onclick = () => update('telegram_iniciar');
  check.onclick = refresh;
  disconnect.onclick = () => update('telegram_desconectar');
  return {
    refresh,
    setUser(id) {
      revision++;
      userId = id;
      pending = connect.disabled = disconnect.disabled = false;
      section.hidden = !id;
      open.removeAttribute('href');
      render(id ? 'checking' : 'guest');
      refresh();
    },
  };
}
