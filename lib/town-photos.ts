import type { StaticImageData } from "next/image";

import addlestone from "@/assets/towns/addlestone.jpg";
import aldershot from "@/assets/towns/aldershot.jpg";
import alton from "@/assets/towns/alton.jpg";
import andover from "@/assets/towns/andover.jpg";
import basingstoke from "@/assets/towns/basingstoke.jpg";
import bracknell from "@/assets/towns/bracknell.jpg";
import byfleet from "@/assets/towns/byfleet.jpg";
import camberley from "@/assets/towns/camberley.jpg";
import chertsey from "@/assets/towns/chertsey.jpg";
import cranleigh from "@/assets/towns/cranleigh.jpg";
import farnborough from "@/assets/towns/farnborough.jpg";
import farnham from "@/assets/towns/farnham.jpg";
import fleet from "@/assets/towns/fleet.jpg";
import godalming from "@/assets/towns/godalming.jpg";
import guildford from "@/assets/towns/guildford.jpg";
import newHaw from "@/assets/towns/new-haw.jpg";
import sandhurst from "@/assets/towns/sandhurst.jpg";
import shepperton from "@/assets/towns/shepperton.jpg";
import sunbury from "@/assets/towns/sunbury.jpg";
import tadley from "@/assets/towns/tadley.jpg";
import weybridge from "@/assets/towns/weybridge.jpg";
import winchester from "@/assets/towns/winchester.jpg";
import woking from "@/assets/towns/woking.jpg";
import wokingham from "@/assets/towns/wokingham.jpg";

/**
 * Town photographs and the attribution each one's licence requires.
 *
 * We have no photography of our own for the 24 towns, so these come from
 * Wikimedia Commons (mostly Geograph). Nearly all are CC BY-SA, which means
 * the credit line is not optional: every page that shows a photo has to name
 * the photographer, name the licence and link to it. `PhotoCredit`
 * renders that; do not drop it when restyling a page.
 *
 * Files are cropped to 3:2 at 1600px wide, so "cropped" is declared in the
 * credit too (share-alike counts a crop as an adaptation).
 *
 * To replace one with our own photograph: drop a 3:2 JPEG at
 * assets/towns/<slug>.jpg and delete that slug's entry below.
 */
export type TownPhoto = {
  image: StaticImageData;
  alt: string;
  author: string;
  source: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
};

type Credit = Omit<TownPhoto, "image">;

// Static imports so next/image gets intrinsic dimensions (and a blur
// placeholder) at build time, and each file is hashed and optimised like any
// other imported asset.
const FILES: Record<string, StaticImageData> = {
  "addlestone": addlestone,
  "aldershot": aldershot,
  "alton": alton,
  "andover": andover,
  "basingstoke": basingstoke,
  "bracknell": bracknell,
  "byfleet": byfleet,
  "camberley": camberley,
  "chertsey": chertsey,
  "cranleigh": cranleigh,
  "farnborough": farnborough,
  "farnham": farnham,
  "fleet": fleet,
  "godalming": godalming,
  "guildford": guildford,
  "new-haw": newHaw,
  "sandhurst": sandhurst,
  "shepperton": shepperton,
  "sunbury": sunbury,
  "tadley": tadley,
  "weybridge": weybridge,
  "winchester": winchester,
  "woking": woking,
  "wokingham": wokingham,
};

const CREDITS: Record<string, Credit> = {
  bracknell: {
    alt: "Bracknell town centre",
    author: "Des Blenkinsopp",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Downtown_Bracknell_-_geograph.org.uk_-_5342466.jpg",
  },
  wokingham: {
    alt: "Wokingham Town Hall",
    author: "Gareth James",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Wokingham_Town_Hall_-_geograph.org.uk_-_2432464.jpg",
  },
  sandhurst: {
    alt: "Sandhurst High Street",
    author: "Oscar Taylor",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:126-128_High_Street,_Sandhurst_-_geograph.org.uk_-_7773010.jpg",
  },
  basingstoke: {
    alt: "Basingstoke town centre",
    author: "Mr Ignavy",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Basingstoke_town_centre_-_geograph.org.uk_-_7680651.jpg",
  },
  winchester: {
    alt: "Winchester High Street",
    author: "Chris Morgan",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Winchester_High_Street_-_geograph.org.uk_-_2856819.jpg",
  },
  andover: {
    alt: "Andover High Street",
    author: "Roger Cornfoot",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:High_Street,_Andover_-_geograph.org.uk_-_1932106.jpg",
  },
  alton: {
    alt: "Alton High Street",
    author: "Colin Smith",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Alton_-_High_Street_-_geograph.org.uk_-_6605963.jpg",
  },
  fleet: {
    alt: "the clock tower in Fleet",
    author: "Colin Smith",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Fleet_-_Clock_Tower_-_geograph.org.uk_-_3370670.jpg",
  },
  farnborough: {
    alt: "St Peter's Church, Farnborough",
    author: "Lewis Hulbert",
    source: "Wikimedia Commons",
    licence: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:St_Peter%27s_Church,_Farnborough_from_the_road.JPG",
  },
  tadley: {
    alt: "shops on Mulfords Hill, Tadley",
    author: "Alan Pascoe",
    source: "Wikimedia Commons",
    licence: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:TadleyShopping.jpg",
  },
  chertsey: {
    alt: "Chertsey Bridge over the Thames",
    author: "Jim Osley",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Chertsey_Bridge_-_geograph.org.uk_-_3037289.jpg",
  },
  weybridge: {
    alt: "the River Wey at Weybridge",
    author: "Victor Ochieng",
    source: "Flickr",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:River_Wey_and_River_House,_Wey_Road,_Weybridge,_Surrey.jpg",
  },
  addlestone: {
    alt: "Coxes Lock Mill, Addlestone",
    author: "Victor Ochieng",
    source: "Flickr",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Coxes_Lock_Mill_%26_Apartments,_Addlestone,_Surrey.jpg",
  },
  "new-haw": {
    alt: "New Haw Lock on the Wey Navigation",
    author: "Peter S",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:New_Haw_Lock_%E2%80%93_view_north_-_geograph.org.uk_-_4979789.jpg",
  },
  byfleet: {
    alt: "shops on High Road, Byfleet",
    author: "Colin Smith",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:High_Road,_Byfleet_-_geograph.org.uk_-_2298323.jpg",
  },
  woking: {
    alt: "Woking High Street",
    author: "Colin Smith",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Woking_-_High_Street_-_geograph.org.uk_-_8067784.jpg",
  },
  shepperton: {
    alt: "Church Square, Shepperton",
    author: "Des Blenkinsopp",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Church_Square,_Shepperton_-_geograph.org.uk_-_8045570.jpg",
  },
  sunbury: {
    alt: "St Mary's Church, Sunbury, from the Thames",
    author: "AndyScott",
    source: "Wikimedia Commons",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Sunbury,_St_Mary%27s_Church,_view_from_the_riverside.jpg",
  },
  guildford: {
    alt: "Guildford High Street",
    author: "Colin Smith",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Guildford_-_High_Street_-_geograph.org.uk_-_6696782.jpg",
  },
  farnham: {
    alt: "Castle Street, Farnham",
    author: "BabelStone",
    source: "Wikimedia Commons",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:View_of_Castle_Street_Farnham_looking_north_2022-09-29.jpg",
  },
  camberley: {
    alt: "High Street, Camberley",
    author: "Mertbiol",
    source: "Wikimedia Commons",
    licence: "CC0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Former_Cambridge_Hotel,_High_Street,_Camberley,_Surrey.jpg",
  },
  aldershot: {
    alt: "Municipal Gardens, Aldershot",
    author: "Des Blenkinsopp",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Municipal_Gardens,_Aldershot_-_geograph.org.uk_-_8122310.jpg",
  },
  godalming: {
    alt: "Godalming High Street",
    author: "Peter Trimming",
    source: "Geograph",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:High_Street,_Godalming,_Surrey_-_geograph.org.uk_-_2963417.jpg",
  },
  cranleigh: {
    alt: "Cranleigh High Street",
    author: "Mertbiol",
    source: "Wikimedia Commons",
    licence: "CC0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Cranleigh_Arts_Centre,_High_Street,_Cranleigh,_Surrey_-_June_2025_-_01.jpg",
  },
};

/** Photo for a town slug, or undefined if we haven't got one yet. */
export function townPhoto(slug: string): TownPhoto | undefined {
  const credit = CREDITS[slug];
  const image = FILES[slug];
  if (!credit || !image) return undefined;
  return { image, ...credit };
}
