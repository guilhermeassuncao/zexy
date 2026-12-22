function localEntries() {
  try {
    const following = JSON.parse(localStorage.getItem('jogo-em-oferta-seguindo') || '[]');
    return following.map(pair => pair[0]).filter(slug => /^[a-z0-9-]+-switch(-2)?$/.test(slug))
      .map(jogo => ({ lista: 'seguindo', jogo }));
  } catch { return []; }
}

export async function startAccount(url, key, botName) {
  const followIntentKey = 'zexy-seguir-apos-login';
  let followAfterLogin;
  try {
    if (new URLSearchParams(location.search).has('code')) {
      const intent = JSON.parse(sessionStorage.getItem(followIntentKey) || 'null');
      if (/^[a-z0-9-]+-switch(-2)?$/.test(intent?.slug || '')) followAfterLogin = intent;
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
  const detailButton = find('game-follow');
  const gameSlug = detailButton?.dataset.slug;
  const telegram = telegramSettings(client, find, botName);
  const lists = gameSlug ? detailList(detailButton, find('game-follow-status'), telegram && find('game-alert-settings'), openAccount)
    : window.zexyLists;
  const table = () => client.from('listas_jogos');
  let requestedSlug;
  let user, generation = 0, queue = Promise.resolve();
  function task(operation) {
    const rev = generation;
    const id = user?.id;
    queue = queue.then(async () => {
      if (rev !== generation || !id) return false;
      const { error } = await operation(id);
      if (error) throw error;
      return rev === generation;
    }).catch(() => {
      if (rev === generation) {
        status.textContent = 'Falha ao sincronizar. Confira sua conexão e abra a conta novamente.';
        lists.notify('A lista não foi sincronizada. Confira sua conexão.');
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
        lists.setAccount({ id, change }, rows);
        const missing = !gameSlug && localEntries().some(entry => !rows.some(row => row.jogo === entry.jogo));
        find('merge').hidden = !missing;
        status.textContent = 'Listas sincronizadas.';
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
      label.textContent = next ? 'Conta' : 'Entrar';
      button.setAttribute('aria-label',next ? 'Minha conta' : 'Entrar');
    }
    signin.hidden = !!next;
    find('logout').hidden = !next;
    find('merge').hidden = true;
    status.textContent = next ? 'Sincronizando…' : '';
    info.textContent = next ? next.email || 'Conta conectada' : 'Entre para acessar sua lista de jogos seguidos.';
    lists.setAccount(next ? {id:next.id, change} : null, [], Boolean(next));
    telegram?.setUser(next?.id);
    if (!next) return;
    const intent = followAfterLogin;
    followAfterLogin = undefined;
    if (!intent) {
      sync();
      return;
    }
    change('seguindo', intent.slug, true).then(saved => {
      if (saved && intent.detail === true) location.replace(`/jogos/${intent.slug}/`);
      else sync();
    });
  }
  function openAccount(slug) {
    requestedSlug = slug;
    title.textContent = !user && slug ? 'Entre para seguir este jogo' : 'Sua conta';
    if (!user) info.textContent = 'Entre com Google para seguir jogos. Conecte o Telegram na sua conta para receber avisos de promoção.';
    if (!dialog.open) dialog.showModal();
    if (user) sync();
    else signin.focus();
    telegram?.refresh();
  }
  lists.requestLogin = openAccount;
  if (button) button.onclick = () => openAccount();
  signin.onclick = async () => {
    try {
      if (requestedSlug) sessionStorage.setItem(followIntentKey, JSON.stringify({slug: requestedSlug, detail: Boolean(gameSlug)}));
      else sessionStorage.removeItem(followIntentKey);
    } catch { /* O login continua sem retomar a ação se o armazenamento estiver bloqueado. */ }
    const {error} = await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin + '/'}});
    if (error) status.textContent = 'Não foi possível iniciar o login com Google.';
  };
  find('merge').onclick = () => {
    task(id => table().upsert(localEntries().map(row=>({...row,user_id:id})),{ignoreDuplicates:true}));
    sync();
  };
  find('logout').onclick = async () => {
    await queue;
    const {error} = await client.auth.signOut({scope:'local'});
    if (error) status.textContent = 'Não foi possível encerrar a sessão.';
    else dialog.close();
  };
  window.addEventListener('focus', () => {
    if (user) sync();
    if (dialog.open) telegram?.refresh();
  });
  client.auth.onAuthStateChange((event,session) => {
    if (['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event)) show(session?.user);
  });
}

function detailList(button, status, settings, openAccount) {
  const label = button.querySelector('span');
  let account;
  let following = false;
  let changing = false;

  function render() {
    label.textContent = following ? 'Seguindo' : 'Seguir jogo';
    button.title = following ? 'Deixar de seguir' : 'Seguir jogo';
    button.setAttribute('aria-pressed', String(following));
    if (settings) settings.hidden = !following;
  }

  if (settings) settings.onclick = () => openAccount();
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
      status.textContent = add ? 'Jogo adicionado à sua lista de seguidos.' : 'Você deixou de seguir este jogo.';
    }
    changing = button.disabled = false;
  };
  return {
    notify(message) {
      status.textContent = message;
      if (!changing) button.disabled = false;
    },
    setAccount(user, entries, loading = false) {
      account = user;
      following = entries.some(entry => entry.lista === 'seguindo' && entry.jogo === button.dataset.slug);
      button.hidden = false;
      button.disabled = loading || changing;
      render();
    },
  };
}

function telegramSettings(client, find, botName) {
  if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(botName || '')) return;
  const section = find('telegram');
  const connect = find('telegram-connect');
  const open = find('telegram-open');
  const disconnect = find('telegram-disconnect');
  const status = find('telegram-status');
  let userId;
  let revision = 0;
  let pending = false;

  function render(connected) {
    connect.hidden = connected;
    disconnect.hidden = !connected;
    if (connected) {
      open.hidden = true;
      open.removeAttribute('href');
    }
    status.textContent = connected ? 'Telegram conectado. Você receberá avisos dos jogos que segue.'
      : open.hidden ? 'Receba um aviso quando um jogo que você segue entrar em promoção.'
      : 'Abra o bot e toque em Iniciar para concluir a conexão.';
  }

  async function refresh() {
    if (!userId || pending) return;
    const request = ++revision;
    const { data, error } = await client.rpc('telegram_conectado');
    if (request !== revision) return;
    if (error) status.textContent = 'Não foi possível consultar o Telegram.';
    else render(data);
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
      open.hidden = false;
      render(false);
    } else {
      open.hidden = true;
      open.removeAttribute('href');
      await refresh();
    }
  }

  connect.onclick = () => update('telegram_iniciar');
  disconnect.onclick = () => update('telegram_desconectar');
  return {
    refresh,
    setUser(id) {
      revision++;
      userId = id;
      pending = connect.disabled = disconnect.disabled = false;
      section.hidden = !id;
      connect.hidden = disconnect.hidden = open.hidden = true;
      open.removeAttribute('href');
      status.textContent = '';
      refresh();
    },
  };
}
