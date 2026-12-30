import { glue } from '../guias/tipos.ts';
import { storeLink } from '../shopee.js';

/** Uma loja que vende o cartão. `values` são os valores que ela mostrava em `checkedOn`, todos pelo preço do cartão.
 * No Mercado Livre, são os valores dos links de afiliado: o preço de cada anúncio não foi lido. */
export interface CardShop { name: string; /** "no Mercado Livre". Sem ele, "na". */ article?: 'o'; /** A página da loja. */ url?: string; /** De onde vem a confiança na loja. */ trust: string; official?: boolean;
  /** Só serve para dar a outra pessoa: não entra na conta de quanto falta para um jogo seu. */ forFriend?: boolean;
  values: number[]; /** O endereço de cada valor, quando a loja tem uma página para ele. */ links?: Record<number, string>;
  /** Os links dão comissão ao Zexy: eles vêm primeiro, um por valor, e a página avisa. */ affiliate?: boolean;
  /** Sem ele, a página não fala de pagamento: a loja não informa. */ pay?: string; code: string; refund: string; /** O que conferir nela antes de pagar. */ watch?: string; /** Sem ele, o botão diz "Ver na" e o nome da loja. */ button?: string }

/** O texto de uma página de gift card. Todo número daqui foi conferido na fonte em `checkedOn`. Entram a loja da própria marca e as que dão
 * comissão ao Zexy. O dono não quer as outras (25/12/2026): cada uma volta quando ele tiver o afiliado dela. */
export interface GiftCard {
  /** O endereço da página e o nome das artes (src/assets/cartoes/). */ slug: string;
  name: string; short: string;
  /** Os consoles do site que usam este cartão. Sem nenhum, a loja digital dele não está no site. */ platforms: string[];
  seo: { title: string; description: string };
  checkedOn: string;
  answer: string;
  /** O quadro de preço do topo. */ price: [label: string, value: string, detail: string];
  /** Os valores que passam no cartão do topo. */ faces: number[];
  facts: [label: string, value: string][];
  /** O que dá para comprar com cada valor. Sem `plans`, entram as ofertas do dia. */
  spend: { title: string; text: string; /** Como chamar cada valor, se não for "Cartão". */ unit?: string; values: number[]; plans?: { name: string; time: string; price: number }[]; note: string; link: [label: string, path: string] };
  shops: { text: string; list: CardShop[]; note: string };
  /** A calculadora. `picks` são os atalhos de preço. Sem eles, entram jogos em promoção no dia. */
  sum: { /** Se não for "Qual cartão comprar". */ title?: string; text: string; picks?: [name: string, price: number][]; note: string };
  redeem: { text: string; ways: { title: string; steps: string[] }[]; tip: string };
  yes: string[];
  no: string[];
  care: [title: string, text: string][];
  questions: [question: string, answer: string][];
  sources: [name: string, url: string][];
  /** Páginas do site que combinam com esta. */ links: [label: string, path: string][];
}

export const giftCard = (card: GiftCard) => glue(card) as GiftCard;

/**
 * Os cartões com selo oficial na Shopee, da loja "Gift Card e Recarga de Celular" (962032865). O preço é o valor do cartão.
 * @param links o link de afiliado de cada valor, que abre direto o anúncio dele.
 */
export const shopee = (links: Record<number, string>): CardShop => ({ name: 'Shopee', trust: 'Loja com selo Oficial na Shopee',
  values: Object.keys(links).map(Number), links, affiliate: true,
  pay: 'Pix ou cartão de crédito', code: 'No app, em até 24 horas', refund: 'Não aceita' });
/**
 * Os mesmos cartões no Mercado Livre. A página de um valor pode trocar de vendedor, e o preço muda junto: o aviso da seção diz isso.
 * @param links o link de afiliado de cada valor, como saiu do gerador deles: o programa não deixa encurtar nem editar.
 */
export const mercadoLivre = (links: Record<number, string>): CardShop => ({ name: 'Mercado Livre', article: 'o', trust: 'Veja o vendedor no anúncio',
  values: Object.keys(links).map(Number), links, affiliate: true,
  pay: 'Pix ou cartão, com parcelas', code: 'Na sua conta, após o pagamento', refund: 'Não aceita',
  watch: 'No Mercado Livre, a mesma página pode trocar de vendedor. Antes de pagar, veja se o preço é o valor do cartão.' });
/**
 * O cartão com a KaBuM! entre as lojas. Os links vêm da lista de produtos dela, que o Zexy Engine lê todo dia (src/data/kabum.json).
 * Sem a lista, ou com ela vencida, o cartão sai como estava.
 * @param data o arquivo src/data/kabum.json
 */
export function withKabum(card: GiftCard, data: { cartoes?: Record<string, Record<string, string>>; vence_em?: string }, now: number): GiftCard {
  const links = Object.fromEntries(Object.entries(data.cartoes?.[card.slug] ?? {}).filter(([, link]) => storeLink(link)?.store === 'KaBuM!').map(([value, link]) => [Number(value), link]));
  const values = Object.keys(links).map(Number);
  if (!values.length || !(Date.parse(data.vence_em ?? '') > now)) return card;
  const list = [...card.shops.list];
  // Logo antes do Mercado Livre, que é a única em que outra pessoa pode vender.
  list.splice(list.findIndex(({ name }) => name === 'Mercado Livre'), 0, { name: 'KaBuM!', trust: 'Vendido pela própria KaBuM!', values, links, affiliate: true, pay: 'Pix', code: 'Por e-mail', refund: 'Só se a lei obrigar' });
  return { ...card, shops: { ...card.shops, list }, sources: [...card.sources, ['KaBuM!: cartões e regra de devolução', 'https://www.kabum.com.br/produto/648325']] };
}
export const mercadoLivreSources: GiftCard['sources'] = [
  ['Mercado Livre: devolução de produto digital', 'https://www.mercadolivre.com.br/eletronicos/digital-goods/devolucao-e-reembolso'],
  ['Canaltech: como chega o cartão do Mercado Livre', 'https://canaltech.com.br/games/playstation-gift-card-de-r-530-sai-por-r-470-e-garante-resident-evil-requiem/'],
];
export const shopeeSources: GiftCard['sources'] = [
  ['Shopee: preço sem taxa', 'https://help.shopee.com.br/portal/4/article/136275-%5BProdutos-Digitais%5D-Existe-alguma-taxa-adicional-nas-compras-de-Vale-Presente-Shopee-ou-Gift-Cards-Parceiros'],
  ['Shopee: formas de pagamento', 'https://help.shopee.com.br/portal/4/article/130029-%5BProdutos-Digitais%5D-O-que-s%C3%A3o-Vale-Presente-Shopee-e-Gift-Card-Parceiros'],
  ['Shopee: entrega do código', 'https://help.shopee.com.br/portal/4/article/130582-%5BProdutos-Digitais%5D-Como-resgato-o-meu-Gift-Card-Parceiros'],
  ['Shopee: devolução de gift card', 'https://help.shopee.com.br/portal/4/article/130031-%5BProdutos-Digitais%5D-Posso-cancelar-a-compra-de-um-gift-card/cart%C3%A3o-presente'],
  ['Shopee: prazo de 180 dias', 'https://help.shopee.com.br/portal/4/article/128446-%5BPol%C3%ADtica%5D%20Termos%20e%20Condi%C3%A7%C3%B5es%20de%20Compra%20de%20Cart%C3%B5es%20Presente'],
];
