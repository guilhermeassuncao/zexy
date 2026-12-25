import phone from '../../assets/controles/controle-celular.webp';
import wide from '../../assets/controles/controle-pc.webp';
import pro from '../../assets/controles/controle-pro.webp';
import dual from '../../assets/consoles/ps5/controle.webp';
import joycon from '../../assets/consoles/switch/joycon-azul.webp';
import xbox from '../../assets/consoles/xbox/controle-preto.webp';
import type { DeviceSlug, Pad } from './tipos';

/** O desenho do controle de cada aparelho. */
export const deviceArt: Record<DeviceSlug, ImageMetadata> = { switch: pro, xbox, ps5: dual, pc: wide, celular: phone };

/** O desenho que entra no lugar da foto quando não há oferta. */
export const padArt = (key: string, pad: Pad) => key.startsWith('joy-con') ? joycon : pad.brand === 'Nintendo' ? pro : pad.brand === 'Sony' ? dual
  : pad.brand === 'Microsoft' ? xbox : Object.keys(pad.works)[0] === 'celular' ? phone : wide;
