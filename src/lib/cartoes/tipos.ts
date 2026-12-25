import { glue } from '../guias/tipos.ts';

/** Uma loja que vende o cartão. `values` são os valores que ela mostrava em `checkedOn`, todos pelo preço do cartão. */
export interface CardShop { name: string; url: string; /** De onde vem a confiança na loja. */ trust: string; official?: boolean;
  /** Só serve para dar a outra pessoa: não entra na conta de quanto falta para um jogo seu. */ forFriend?: boolean;
  values: number[]; /** Sem ele, a página não fala de pagamento: a loja não informa. */ pay?: string; code: string; refund: string; /** Sem ele, o botão diz "Ver na" e o nome da loja. */ button?: string }

/** O texto de uma página de gift card. Todo número daqui foi conferido na fonte em `checkedOn`. */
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

/** Os cartões com selo oficial na Shopee. O preço é o valor do cartão, e a comissão de afiliado é zero. */
export const shopee = (values: number[]): CardShop => ({ name: 'Shopee', url: 'https://shopee.com.br/shop/962032865', trust: 'Loja com selo Oficial na Shopee', values,
  pay: 'Pix ou cartão de crédito', code: 'No app, em até 24 horas', refund: 'Não aceita' });
export const shopeeSources: GiftCard['sources'] = [
  ['Shopee: devolução de gift card', 'https://help.shopee.com.br/portal/4/article/130031-%5BProdutos-Digitais%5D-Posso-cancelar-a-compra-de-um-gift-card/cart%C3%A3o-presente'],
  ['Shopee: prazo de 180 dias', 'https://help.shopee.com.br/portal/4/article/128446-%5BPol%C3%ADtica%5D%20Termos%20e%20Condi%C3%A7%C3%B5es%20de%20Compra%20de%20Cart%C3%B5es%20Presente'],
];
