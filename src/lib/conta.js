function localEntries() {
  try {
    const favorites = JSON.parse(localStorage.getItem('jogo-em-oferta-favoritos') || '[]');
    const following = JSON.parse(localStorage.getItem('jogo-em-oferta-seguindo') || '[]');
    return [
      ...favorites.filter(id => /^7\d{13}$/.test(id)).map(jogo => ({ lista: 'favorito', jogo })),
      ...following.map(pair => pair[0]).filter(slug => /^[a-z0-9-]+-switch(-2)?$/.test(slug))
        .map(jogo => ({ lista: 'seguindo', jogo })),
    ];
  } catch { return []; }
}

export async function startAccount(url, key, botName) {
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(url, key, { auth: { flowType: 'pkce' } });
  const lists = window.zexyLists;
  const find = id => document.getElementById(id);
  const button = find('account');
  const dialog = find('account-dialog');
  const label = button.querySelector('span');
  const status = find('account-status');
  const telegram = telegramSettings(client, find, botName);
  const table = () => client.from('listas_jogos');
  let user, generation = 0, queue = Promise.resolve();
  function task(operation) {
    const rev = generation;
    const id = user?.id;
    queue = queue.then(async () => {
      if (rev !== generation || !id) return;
      const { error } = await operation(id);
      if (error) throw error;
    }).catch(() => {
      if (rev === generation) {
        status.textContent = 'Falha ao sincronizar. Confira sua conexão e abra a conta novamente.';
        lists.notify('A lista não foi sincronizada. Confira sua conexão.');
      }
    });
  }
  function change(lista, jogo, add) {
    task(id => add ? table().upsert({user_id:id, lista, jogo}, {ignoreDuplicates:true})
      : table().delete().eq('user_id',id).eq('lista',lista).eq('jogo',jogo));
  }
  function sync() {
    const rev = generation;
    task(async id => {
      let rows = [];
      for (let start=0;;start+=500) {
        const { data, error } = await table().select('lista,jogo').eq('user_id',id)
          .order('lista').order('jogo').range(start,start+499);
        if (error) throw error;
        rows.push(...data);
        if (data.length<500) break;
      }
      if (rev === generation) {
        lists.setAccount({ id, change }, rows);
        const missing = localEntries().some(e => !rows.some(r => r.lista === e.lista && r.jogo === e.jogo));
        find('merge').hidden = !missing;
        status.textContent = 'Listas sincronizadas.';
      }
      return {};
    });
  }
  function show(next) {
    if (next?.id === user?.id && !button.hidden) return;
    generation++;
    user = next;
    button.hidden = false;
    label.textContent = next ? 'Conta' : 'Entrar';
    button.setAttribute('aria-label',next ? 'Minha conta' : 'Entrar');
    find('signin').hidden = !!next;
    find('logout').hidden = !next;
    find('merge').hidden = true;
    status.textContent = next ? 'Sincronizando…' : '';
    find('account-info').textContent = next ? next.email || 'Conta conectada'
      : 'Entre para acessar seus favoritos e jogos seguidos em outros aparelhos. Você escolhe se quer importar as listas deste navegador.';
    lists.setAccount(next ? {id:next.id, change} : null, []);
    telegram?.setUser(next?.id);
    if (next) sync();
  }
  button.onclick = () => {
    dialog.showModal();
    if (user) sync();
    telegram?.refresh();
  };
  find('signin').onclick = async () => {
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
