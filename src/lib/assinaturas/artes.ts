import pass from '../../assets/acessorios/passe.webp';
import dual from '../../assets/consoles/ps5/controle.webp';
import xbox from '../../assets/consoles/xbox/controle-branco.webp';
import pro from '../../assets/controles/controle-pro.webp';
import type { SubSlug } from './tipos';

export { pass };
/** O controle que acompanha a credencial no desenho de cada assinatura. */
export const subArt: Record<SubSlug, ImageMetadata> = { 'game-pass': xbox, 'ps-plus': dual, 'nintendo-switch-online': pro };
