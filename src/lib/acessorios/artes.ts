import base from '../../assets/acessorios/base.webp';
import caseArt from '../../assets/acessorios/estojo.webp';
import drive from '../../assets/acessorios/hd-externo.webp';
import headset from '../../assets/acessorios/headset.webp';
import memory from '../../assets/acessorios/memoria.webp';
import ssd from '../../assets/acessorios/ssd.webp';
import wheel from '../../assets/acessorios/volante.webp';
import type { GearArt, GearSlug } from './tipos';

export const gearArt: Record<GearArt, ImageMetadata> = { ssd, 'hd-externo': drive, memoria: memory, headset, base, volante: wheel, estojo: caseArt };
/** O desenho do cartão de cada página e, no topo dela, os três que se juntam. */
export const pageArt: Record<GearSlug, [GearArt, GearArt, GearArt]> = {
  ps5: ['base', 'headset', 'volante'], 'ssd-ps5': ['ssd', 'ssd', 'ssd'], ps4: ['hd-externo', 'headset', 'base'],
  xbox: ['volante', 'headset', 'hd-externo'], 'switch-2': ['memoria', 'estojo', 'volante'], switch: ['estojo', 'memoria', 'volante'],
};
