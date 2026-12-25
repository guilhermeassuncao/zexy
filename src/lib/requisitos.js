// O que o PC precisa ter para rodar um jogo da Steam, em palavras. Os dados saem de src/data/requisitos-steam.json (scripts/requisitos.mjs).
/**
 * @typedef {{ so?: string, cpu?: string, ram?: string, video?: string, disco?: string, ssd?: 'obrigatorio' | 'recomendado' }} Level
 * @typedef {{ id: string, readAt: string, min?: Level, rec?: Level, mac?: boolean, linux?: boolean }} Requirements
 */
const list = new Intl.ListFormat('pt-BR');
const number = new Intl.NumberFormat('pt-BR');

/** @param {string | undefined} text "16 GB" ou "512 MB", em GB */
const giga = text => {
  const [, value, unit] = text?.match(/(\d+(?:[.,]\d+)?)\s*([MG])B/i) ?? [];
  return value ? Number(value.replace(',', '.')) / (unit.toUpperCase() === 'M' ? 1024 : 1) : 0;
};
/** Um valor simples, como "2500 MB", sai como está na tabela. @param {string | undefined} text */
const plainSize = text => {
  const size = giga(text);
  const [, value, unit] = text?.match(/^(\d+(?:[.,]\d+)?)\s*(MB|GB)$/i) ?? [];
  return value ? `${number.format(Number(value.replace(',', '.')))} ${unit.toUpperCase()}` : size < 1 ? `${Math.round(size * 1024)} MB` : `${number.format(Math.round(size * 10) / 10)} GB`;
};

/** Com um tamanho para o Windows XP e outro para os novos, vale o maior: a Steam só abre no Windows 10. @param {string | undefined} text */
const forToday = text => /\bXP\b|Vista|\b32 bits/i.test(text ?? '') ? text?.match(/\d+(?:[.,]\d+)?\s*[MG]B/gi)?.sort((a, b) => giga(b) - giga(a))[0] : text;

/** @param {Level} [level] */
const storage = level => level?.disco ? level.ssd === 'obrigatorio' ? `${level.disco} em SSD` : level.ssd ? `${level.disco}, de preferência em SSD` : level.disco
  : level?.ssd && (level.ssd === 'obrigatorio' ? 'SSD obrigatório' : 'De preferência em SSD');

/** As linhas da tabela que têm alguma informação. @param {Requirements} entry @returns {{ label: string, min?: string, rec?: string }[]} */
export const requirementRows = ({ min, rec }) => /** @type {const} */ ([
  ['Memória', 'ram'], ['Placa de vídeo', 'video'], ['Processador', 'cpu'], ['Espaço livre', 'disco'], ['Sistema', 'so'],
]).map(([label, key]) => ({ label, min: key === 'disco' ? storage(min) : min?.[key], rec: key === 'disco' ? storage(rec) : rec?.[key] }))
  .filter(({ min, rec }) => min || rec);

/** A resposta curta, que vem antes da tabela. @param {Requirements} entry */
export function requirementText({ min, rec, mac, linux }) {
  const [least, most] = [forToday(min?.ram), forToday(rec?.ram)];
  const [memory, disk, better] = [giga(least), giga(min?.disco), giga(most)];
  const needs = [...(memory ? [`${plainSize(least)} de memória`] : []), ...(disk ? [`${plainSize(min?.disco)} livres no ${min?.ssd === 'obrigatorio' ? 'SSD' : 'disco'}`] : min?.ssd === 'obrigatorio' ? ['um SSD'] : [])];
  const system = (min ?? rec)?.so;
  const other = [...(mac ? ['Mac'] : []), ...(linux ? ['Linux'] : [])];
  return [
    needs.length && `O PC precisa de pelo menos ${list.format(needs)}.`,
    !min && rec && `O estúdio só informou o recomendado${better ? `, que são ${plainSize(most)} de memória` : ''}.`,
    memory && better > memory && `Para jogar com folga, o recomendado são ${plainSize(most)} de memória.`,
    // Desde janeiro de 2024, o programa da Steam não abre nos Windows antigos, que as páginas dos jogos ainda citam.
    system && /\b(?:7|8|8\.1|vista|xp|2000|98)\b/i.test(system) && !/\b1[01]\b/.test(system) && 'A Steam só funciona no Windows 10 ou mais novo, mesmo que o jogo aceite um mais antigo.',
    other.length && `Também tem versão para ${list.format(other)}.`,
  ].filter(Boolean).join(' ');
}
