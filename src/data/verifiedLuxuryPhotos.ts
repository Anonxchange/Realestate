// Visually inspected & verified luxury architectural photography, classified by
// architectural theme ('modern' | 'classic' | 'coastalAlpine') and room category.
// Guarantees 204 unique cover photos (136 US + 68 UK) and cohesive 10-photo room-by-room tours.

export type ArchitecturalTheme = 'modern' | 'classic' | 'coastalAlpine';

export interface StyleRoomPools {
  living: string[];
  kitchen: string[];
  dining: string[];
  primaryBedroom: string[];
  guestSuite: string[];
  foyerStair: string[];
  spaBath: string[];
  loungeStudy: string[];
  outdoorTerrace: string[];
  secondaryLiving: string[];
}

// ============================================================================
// 1. UNIQUE COVER PHOTO POOLS (204 TOTAL: 68 UK + 136 US — ZERO DUPLICATES)
// ============================================================================

// 30 Classic British & Heritage Exteriors (Belgravia, Mayfair, Kensington, Cotswolds, Surrey, Georgian/Tudor)
export const UK_EXTERIOR_CLASSIC: string[] = [
  '/assets/veloras/images/estates/uk-estate-01.webp',
  '/assets/veloras/images/estates/uk-estate-02.webp',
  '/assets/veloras/images/estates/uk-estate-03.webp',
  '/assets/veloras/images/estates/uk-estate-04.webp',
  '/assets/veloras/images/estates/uk-estate-05.webp',
  '/assets/veloras/images/estates/uk-estate-06.webp',
  '/assets/veloras/images/estates/uk-estate-07.webp',
  '/assets/veloras/images/estates/uk-estate-08.webp',
  '/assets/veloras/images/estates/uk-estate-09.webp',
  '/assets/veloras/images/estates/uk-estate-10.webp',
  '/assets/veloras/images/estates/uk-estate-11.webp',
  '/assets/veloras/images/estates/uk-estate-12.webp',
  '/assets/veloras/images/estates/uk-estate-13.webp',
  '/assets/veloras/images/estates/uk-estate-14.webp',
  '/assets/veloras/images/estates/uk-estate-15.webp',
  '/assets/veloras/images/estates/uk-estate-16.webp',
  '/assets/veloras/images/estates/uk-estate-17.webp',
  '/assets/veloras/images/estates/uk-estate-18.webp',
  '/assets/veloras/images/estates/uk-estate-19.webp',
  '/assets/veloras/images/estates/uk-estate-20.webp',
  '/assets/veloras/images/estates/uk-estate-21.webp',
  '/assets/veloras/images/estates/uk-estate-22.webp',
  '/assets/veloras/images/estates/uk-estate-23.webp',
  'https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1643389/pexels-photo-1643389.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/259588/pexels-photo-259588.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/259593/pexels-photo-259593.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/259600/pexels-photo-259600.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/259751/pexels-photo-259751.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

// 8 Contemporary UK Glass & Modernist Villa Exteriors (paired strictly with Contemporary UK titles & modern interiors)
export const UK_EXTERIOR_MODERN: string[] = [
  'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600585153490-76fb20a32601?auto=format&fit=crop&w=1200&q=80',
];

// 13 Classic UK Lateral Residence / Penthouse Covers
export const UK_PENTHOUSE_CLASSIC: string[] = [
  'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560448205-4d9b3e6bb6db?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1200&q=80',
  'https://images.pexels.com/photos/1571463/pexels-photo-1571463.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1571470/pexels-photo-1571470.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1571459/pexels-photo-1571459.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1571453/pexels-photo-1571453.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

// 17 Contemporary UK Sky Penthouse / Duplex Covers
export const UK_PENTHOUSE_MODERN: string[] = [
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600573472591-ee6b68d14c68?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600566752355-35792bedcfea?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600585152915-d208bec867a1?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1593696140826-c58b021acf8b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600585154084-4e5fe7c39198?auto=format&fit=crop&w=1200&q=80',
  'https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1571458/pexels-photo-1571458.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1571457/pexels-photo-1571457.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/2089698/pexels-photo-2089698.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

// 39 Modern US Architectural Glass & Contemporary Villa Exteriors
export const US_EXTERIOR_MODERN: string[] = [
  'https://images.unsplash.com/photo-1600585154363-67eb9e2e2099?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600047509358-9dc75507daeb?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1613977257592-4871e5fcd7c4?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1512915922686-57c11dde9b6b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1523217582562-09d0def993a6?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1574362848149-11496d93a7c7?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1602343168117-bb8ffe3e2e9f?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1575517111478-7f6afd0973db?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600607688960-e095ff83135c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600563438938-a9a27216b4f5?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600047509782-20d39509f26d?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600573472592-401b489a3cdc?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1515263487990-61b07816b324?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600573472556-e636c2acda88?auto=format&fit=crop&w=1200&q=80',
  'https://images.pexels.com/photos/323780/pexels-photo-323780.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/323775/pexels-photo-323775.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/323772/pexels-photo-323772.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/323776/pexels-photo-323776.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7031406/pexels-photo-7031406.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7031407/pexels-photo-7031407.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7031408/pexels-photo-7031408.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7031413/pexels-photo-7031413.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7031595/pexels-photo-7031595.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7031607/pexels-photo-7031607.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7031608/pexels-photo-7031608.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7061662/pexels-photo-7061662.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7061672/pexels-photo-7061672.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/8134848/pexels-photo-8134848.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/8134850/pexels-photo-8134850.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/8134820/pexels-photo-8134820.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7031600/pexels-photo-7031600.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

// 24 Classic US Estates (Georgian, Brownstone, Chateau, Limestone, Southern Greek Revival, Mediterranean)
export const US_EXTERIOR_CLASSIC: string[] = [
  '/assets/veloras/images/estates/us-estate-01.webp',
  '/assets/veloras/images/estates/us-estate-02.webp',
  '/assets/veloras/images/estates/us-estate-04.webp',
  '/assets/veloras/images/estates/us-estate-06.webp',
  'https://images.unsplash.com/photo-1505843513577-22bb7d21e455?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1576941089067-2de3c901e126?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1599427303058-f04cbcf4756f?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1480074568708-e7b720bb3f09?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1598228723793-52759bba239c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1605146769289-440113cc3d00?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1567496898669-ee935f5f647a?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1572120360610-d971b9d7767c?auto=format&fit=crop&w=1200&q=80',
  'https://images.pexels.com/photos/280222/pexels-photo-280222.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/280229/pexels-photo-280229.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/206172/pexels-photo-206172.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/209296/pexels-photo-209296.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/209315/pexels-photo-209315.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/208736/pexels-photo-208736.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/221540/pexels-photo-221540.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/3935320/pexels-photo-3935320.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/3958961/pexels-photo-3958961.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

// 13 Coastal, Alpine, Mountain Lodge & Waterfront US Exteriors (Aspen, Jackson Hole, Hamptons, Malibu, Montecito)
export const US_EXTERIOR_COASTAL_ALPINE: string[] = [
  'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1448630360428-65456885c650?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=1200&q=80',
  'https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1438832/pexels-photo-1438832.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/2371975/pexels-photo-2371975.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/5997993/pexels-photo-5997993.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/5997994/pexels-photo-5997994.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7061663/pexels-photo-7061663.jpeg?auto=compress&cs=tinysrgb&w=1200',
  '/assets/veloras/images/estates/us-estate-03.webp',
  '/assets/veloras/images/estates/us-estate-05.webp',
];

// 27 Modern US Penthouse / Architectural Interior Covers
export const US_PENTHOUSE_MODERN: string[] = [
  'https://images.unsplash.com/photo-1600566753151-384129cf4e3e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600210491369-e753d80a41f3?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600607687126-8a3414349a51?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600607686527-6fb886090705?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600585154166-d8897c8f930d?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600566753051-f0b89df2dd90?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600566752229-250ed79470f8?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600563440091-ab11f30e01d3?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600047508788-786f3865b4b9?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1564078516393-cf04bd966897?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600566753104-685f4f24cb4d?auto=format&fit=crop&w=1200&q=80',
  'https://images.pexels.com/photos/2635038/pexels-photo-2635038.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/280232/pexels-photo-280232.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/2227832/pexels-photo-2227832.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/5998120/pexels-photo-5998120.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/6585598/pexels-photo-6585598.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/6585601/pexels-photo-6585601.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/6585750/pexels-photo-6585750.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/6585751/pexels-photo-6585751.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/6782567/pexels-photo-6782567.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/6899438/pexels-photo-6899438.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7061072/pexels-photo-7061072.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

// 21 Classic US Penthouse / Formal Residence Interior Covers
export const US_PENTHOUSE_CLASSIC: string[] = [
  'https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560185009-5bf9f2849488?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560448204-61dc36dc98c8?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1618219740975-d40978bb7378?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1615874959474-d609969a20ed?auto=format&fit=crop&w=1200&q=80',
  'https://images.pexels.com/photos/279719/pexels-photo-279719.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/534151/pexels-photo-534151.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/276625/pexels-photo-276625.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/276746/pexels-photo-276746.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/6283961/pexels-photo-6283961.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/6775268/pexels-photo-6775268.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

// 12 Coastal & Alpine US Interior Covers (vaulted beams, ocean views, warm timber)
export const US_PENTHOUSE_COASTAL_ALPINE: string[] = [
  'https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600210492493-0946911123ea?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560185007-5f0bb1866cab?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560184897-67f4a3f9a7fa?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560448204-603b3fc33ddc?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1556912172-45b7abe8b7e1?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1616137466211-f939a420be84?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1615875605825-5eb9bb5d52ac?auto=format&fit=crop&w=1200&q=80',
  'https://images.pexels.com/photos/6585757/pexels-photo-6585757.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

// Backward-compatible combined arrays (204 unique covers total)
export const UK_EXTERIOR_PHOTOS: string[] = [
  ...UK_EXTERIOR_CLASSIC,
  ...UK_EXTERIOR_MODERN,
];
export const UK_PENTHOUSE_PHOTOS: string[] = [
  ...UK_PENTHOUSE_CLASSIC,
  ...UK_PENTHOUSE_MODERN,
];
export const US_EXTERIOR_PHOTOS: string[] = [
  ...US_EXTERIOR_MODERN,
  ...US_EXTERIOR_CLASSIC,
  ...US_EXTERIOR_COASTAL_ALPINE,
];
export const US_PENTHOUSE_PHOTOS: string[] = [
  ...US_PENTHOUSE_MODERN,
  ...US_PENTHOUSE_CLASSIC,
  ...US_PENTHOUSE_COASTAL_ALPINE,
];

// ============================================================================
// 2. VISUALLY VERIFIED EXTRA ROOMS (SPA BATHS, SUITES, POOLS, ENGLISH GARDENS)
// ============================================================================
const EXTRA_ROOMS = {
  // Luxury Spa Bathrooms
  bathModernSoak:
    'https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=1200&q=80',
  bathModernDarkStone:
    'https://images.unsplash.com/photo-1600566752355-35792bedcfea?auto=format&fit=crop&w=1200&q=80',
  bathModernSlateVessel:
    'https://images.unsplash.com/photo-1604709177225-055f99402ea3?auto=format&fit=crop&w=1200&q=80',
  bathModernOakSlat:
    'https://images.unsplash.com/photo-1631889993959-41b4e9c6e3c5?auto=format&fit=crop&w=1200&q=80',
  bathTravertineSpa:
    'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1200&q=80',
  bathClassicCalacattaBrass:
    'https://images.unsplash.com/photo-1564540583246-934409427776?auto=format&fit=crop&w=1200&q=80',
  bathClassicWhiteMarble:
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
  bathClassicHerringbone:
    'https://images.pexels.com/photos/1910472/pexels-photo-1910472.jpeg?auto=compress&cs=tinysrgb&w=1200',

  // Luxury Bedrooms & Guest Suites
  bedModernGlassPenthouse:
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80',
  bedLuxuryCharcoalBrass:
    'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80',
  bedCoastalTimberPlatform:
    'https://images.unsplash.com/photo-1617325247661-675ab4b64ae2?auto=format&fit=crop&w=1200&q=80',
  bedHotelPaneledSuite:
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80',
  bedClassicEuropeanDrapes:
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
  bedClassicMahoganyPanel:
    'https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg?auto=compress&cs=tinysrgb&w=1200',
  bedClassicCrispWhite:
    'https://images.pexels.com/photos/1454806/pexels-photo-1454806.jpeg?auto=compress&cs=tinysrgb&w=1200',
  bedClassicCountryWood:
    'https://images.pexels.com/photos/279746/pexels-photo-279746.jpeg?auto=compress&cs=tinysrgb&w=1200',

  // Classic Salons, Libraries, Kitchens & Lounges
  livingClassicCoffered:
    'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=80',
  livingClassicFireplace:
    'https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=1200&q=80',
  studyClassicLibrary:
    'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80',
  kitchenClassicWhiteBay:
    'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg?auto=compress&cs=tinysrgb&w=1200',
  loungeModernWalnut:
    'https://images.pexels.com/photos/6585764/pexels-photo-6585764.jpeg?auto=compress&cs=tinysrgb&w=1200',
  loungeModernVelvet:
    'https://images.pexels.com/photos/7534294/pexels-photo-7534294.jpeg?auto=compress&cs=tinysrgb&w=1200',

  // Outdoor Terraces, Pools & English Walled Gardens
  outdoorModernSunsetInfinity:
    'https://images.pexels.com/photos/221457/pexels-photo-221457.jpeg?auto=compress&cs=tinysrgb&w=1200',
  outdoorModernRooftopPool:
    'https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg?auto=compress&cs=tinysrgb&w=1200',
  outdoorClassicLimestonePool:
    'https://images.unsplash.com/photo-1572331165267-854da2b10ccc?auto=format&fit=crop&w=1200&q=80',
  outdoorClassicCypressPool:
    'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=1200&q=80',
  outdoorClassicEnglishRoseGarden:
    'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=1200&q=80',
};

// ============================================================================
// 3. STYLE-MATCHED ROOM-BY-ROOM GALLERY POOLS (MODERN · CLASSIC · COASTAL/ALPINE)
// ============================================================================
export const STYLE_ROOM_GALLERIES: Record<ArchitecturalTheme, StyleRoomPools> = {
  modern: {
    living: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600585152915-d208bec867a1?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600585154084-4e5fe7c39198?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566752229-250ed79470f8?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753104-685f4f24cb4d?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/280232/pexels-photo-280232.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ],
    kitchen: [
      'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753051-f0b89df2dd90?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600047508788-786f3865b4b9?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/1571457/pexels-photo-1571457.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/2635038/pexels-photo-2635038.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/7061072/pexels-photo-7061072.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ],
    dining: [
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1593696140826-c58b021acf8b?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/6585750/pexels-photo-6585750.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/6283961/pexels-photo-6283961.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ],
    primaryBedroom: [
      'https://images.unsplash.com/photo-1600573472591-ee6b68d14c68?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600563440091-ab11f30e01d3?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/6585598/pexels-photo-6585598.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/6585751/pexels-photo-6585751.jpeg?auto=compress&cs=tinysrgb&w=1200',
      EXTRA_ROOMS.bedModernGlassPenthouse,
      EXTRA_ROOMS.bedLuxuryCharcoalBrass,
    ],
    guestSuite: [
      'https://images.unsplash.com/photo-1600585154166-d8897c8f930d?auto=format&fit=crop&w=1200&q=80',
      EXTRA_ROOMS.bedCoastalTimberPlatform,
      EXTRA_ROOMS.bedHotelPaneledSuite,
      EXTRA_ROOMS.bedClassicCrispWhite,
    ],
    foyerStair: [
      'https://images.unsplash.com/photo-1564078516393-cf04bd966897?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1618219740975-d40978bb7378?auto=format&fit=crop&w=1200&q=80',
    ],
    spaBath: [
      EXTRA_ROOMS.bathModernSoak,
      EXTRA_ROOMS.bathModernDarkStone,
      EXTRA_ROOMS.bathModernSlateVessel,
      EXTRA_ROOMS.bathModernOakSlat,
      EXTRA_ROOMS.bathTravertineSpa,
    ],
    loungeStudy: [
      'https://images.unsplash.com/photo-1600210491369-e753d80a41f3?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/1571458/pexels-photo-1571458.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/6585601/pexels-photo-6585601.jpeg?auto=compress&cs=tinysrgb&w=1200',
      EXTRA_ROOMS.loungeModernWalnut,
      EXTRA_ROOMS.loungeModernVelvet,
    ],
    outdoorTerrace: [
      'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753151-384129cf4e3e?auto=format&fit=crop&w=1200&q=80',
      EXTRA_ROOMS.outdoorModernSunsetInfinity,
      EXTRA_ROOMS.outdoorModernRooftopPool,
    ],
    secondaryLiving: [
      'https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/2227832/pexels-photo-2227832.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/5998120/pexels-photo-5998120.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/2089698/pexels-photo-2089698.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ],
  },

  classic: {
    living: [
      EXTRA_ROOMS.livingClassicCoffered,
      EXTRA_ROOMS.livingClassicFireplace,
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/276625/pexels-photo-276625.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/6775268/pexels-photo-6775268.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.unsplash.com/photo-1560185009-5bf9f2849488?auto=format&fit=crop&w=1200&q=80',
    ],
    kitchen: [
      'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1556912172-45b7abe8b7e1?auto=format&fit=crop&w=1200&q=80',
      EXTRA_ROOMS.kitchenClassicWhiteBay,
      'https://images.pexels.com/photos/279719/pexels-photo-279719.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/534151/pexels-photo-534151.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/6899438/pexels-photo-6899438.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/7061072/pexels-photo-7061072.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ],
    dining: [
      'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560448204-61dc36dc98c8?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/1571470/pexels-photo-1571470.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/276746/pexels-photo-276746.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/6283961/pexels-photo-6283961.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ],
    primaryBedroom: [
      'https://images.unsplash.com/photo-1560448205-4d9b3e6bb6db?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/6782567/pexels-photo-6782567.jpeg?auto=compress&cs=tinysrgb&w=1200',
      EXTRA_ROOMS.bedClassicEuropeanDrapes,
      EXTRA_ROOMS.bedLuxuryCharcoalBrass,
    ],
    guestSuite: [
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80',
      EXTRA_ROOMS.bedClassicCrispWhite,
      EXTRA_ROOMS.bedClassicMahoganyPanel,
      EXTRA_ROOMS.bedClassicCountryWood,
      EXTRA_ROOMS.bedHotelPaneledSuite,
    ],
    foyerStair: [
      'https://images.pexels.com/photos/1571463/pexels-photo-1571463.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/1571459/pexels-photo-1571459.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/1571453/pexels-photo-1571453.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.unsplash.com/photo-1618219740975-d40978bb7378?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=1200&q=80',
    ],
    spaBath: [
      EXTRA_ROOMS.bathClassicCalacattaBrass,
      EXTRA_ROOMS.bathClassicWhiteMarble,
      EXTRA_ROOMS.bathClassicHerringbone,
      EXTRA_ROOMS.bathModernSoak,
    ],
    loungeStudy: [
      'https://images.unsplash.com/photo-1615874959474-d609969a20ed?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/6585601/pexels-photo-6585601.jpeg?auto=compress&cs=tinysrgb&w=1200',
      EXTRA_ROOMS.studyClassicLibrary,
    ],
    outdoorTerrace: [
      EXTRA_ROOMS.outdoorClassicEnglishRoseGarden,
      EXTRA_ROOMS.outdoorClassicCypressPool,
      EXTRA_ROOMS.outdoorClassicLimestonePool,
      'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=80',
    ],
    secondaryLiving: [
      'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80',
    ],
  },

  coastalAlpine: {
    living: [
      'https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560448204-603b3fc33ddc?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/2227832/pexels-photo-2227832.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/5998120/pexels-photo-5998120.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/2089698/pexels-photo-2089698.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ],
    kitchen: [
      'https://images.unsplash.com/photo-1556912172-45b7abe8b7e1?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/534151/pexels-photo-534151.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.pexels.com/photos/279719/pexels-photo-279719.jpeg?auto=compress&cs=tinysrgb&w=1200',
      EXTRA_ROOMS.kitchenClassicWhiteBay,
      'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ],
    dining: [
      'https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/1571470/pexels-photo-1571470.jpeg?auto=compress&cs=tinysrgb&w=1200',
      'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560448204-61dc36dc98c8?auto=format&fit=crop&w=1200&q=80',
      'https://images.pexels.com/photos/6585750/pexels-photo-6585750.jpeg?auto=compress&cs=tinysrgb&w=1200',
    ],
    primaryBedroom: [
      'https://images.unsplash.com/photo-1600573472591-ee6b68d14c68?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560448205-4d9b3e6bb6db?auto=format&fit=crop&w=1200&q=80',
      EXTRA_ROOMS.bedModernGlassPenthouse,
    ],
    guestSuite: [
      'https://images.unsplash.com/photo-1615875605825-5eb9bb5d52ac?auto=format&fit=crop&w=1200&q=80',
      EXTRA_ROOMS.bedCoastalTimberPlatform,
      EXTRA_ROOMS.bedClassicCrispWhite,
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80',
      EXTRA_ROOMS.bedClassicCountryWood,
    ],
    foyerStair: [
      'https://images.unsplash.com/photo-1600210492493-0946911123ea?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1564078516393-cf04bd966897?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1618219740975-d40978bb7378?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=1200&q=80',
    ],
    spaBath: [
      EXTRA_ROOMS.bathTravertineSpa,
      EXTRA_ROOMS.bathModernOakSlat,
      EXTRA_ROOMS.bathModernSoak,
      EXTRA_ROOMS.bathClassicWhiteMarble,
    ],
    loungeStudy: [
      'https://images.unsplash.com/photo-1616137466211-f939a420be84?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560184897-67f4a3f9a7fa?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560185007-5f0bb1866cab?auto=format&fit=crop&w=1200&q=80',
    ],
    outdoorTerrace: [
      'https://images.pexels.com/photos/6585757/pexels-photo-6585757.jpeg?auto=compress&cs=tinysrgb&w=1200',
      EXTRA_ROOMS.outdoorModernSunsetInfinity,
      EXTRA_ROOMS.outdoorClassicLimestonePool,
      'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753151-384129cf4e3e?auto=format&fit=crop&w=1200&q=80',
    ],
    secondaryLiving: [
      'https://images.unsplash.com/photo-1600585152915-d208bec867a1?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
    ],
  },
};

// Backward-compatible flat export
export const LUXURY_GALLERY_INTERIORS: string[] = Array.from(
  new Set([
    ...UK_PENTHOUSE_PHOTOS,
    ...US_PENTHOUSE_PHOTOS,
    ...Object.values(EXTRA_ROOMS),
  ])
);

// ============================================================================
// 4. PHOTO ROOM CAPTION REGISTRY (FOR TOUR PROGRESS LABELS IN PHOTO VIEWER)
// ============================================================================
const PHOTO_ROOM_CAPTION_MAP = new Map<string, string>();

function registerCaptions(urls: string[], caption: string) {
  for (const url of urls) {
    if (!PHOTO_ROOM_CAPTION_MAP.has(url)) {
      PHOTO_ROOM_CAPTION_MAP.set(url, caption);
    }
  }
}

for (const theme of ['modern', 'classic', 'coastalAlpine'] as ArchitecturalTheme[]) {
  const pools = STYLE_ROOM_GALLERIES[theme];
  registerCaptions(pools.living, 'Grand Living Salon');
  registerCaptions(pools.kitchen, "Chef's Kitchen");
  registerCaptions(pools.dining, 'Formal Dining Room');
  registerCaptions(pools.primaryBedroom, 'Primary Bedroom Suite');
  registerCaptions(pools.guestSuite, 'Guest Bedroom Suite');
  registerCaptions(pools.foyerStair, 'Architectural Foyer & Staircase');
  registerCaptions(pools.spaBath, 'Luxury Spa Bathroom');
  registerCaptions(pools.loungeStudy, 'Private Study & Lounge');
  registerCaptions(pools.outdoorTerrace, 'Pool Terrace & Grounds');
  registerCaptions(pools.secondaryLiving, 'Entertaining Salon');
}

// Specific heritage captions for UK / US classic garden & library highlights
PHOTO_ROOM_CAPTION_MAP.set(
  EXTRA_ROOMS.outdoorClassicEnglishRoseGarden,
  'Private Walled Garden'
);
PHOTO_ROOM_CAPTION_MAP.set(
  EXTRA_ROOMS.studyClassicLibrary,
  'Heritage Private Library'
);
PHOTO_ROOM_CAPTION_MAP.set(
  EXTRA_ROOMS.outdoorModernSunsetInfinity,
  'Infinity Pool Terrace'
);
PHOTO_ROOM_CAPTION_MAP.set(
  EXTRA_ROOMS.outdoorModernRooftopPool,
  'Rooftop Sky Pool Deck'
);
PHOTO_ROOM_CAPTION_MAP.set(
  'https://images.pexels.com/photos/6585757/pexels-photo-6585757.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'Panoramic Oceanfront Terrace'
);
PHOTO_ROOM_CAPTION_MAP.set(
  'https://images.pexels.com/photos/6585601/pexels-photo-6585601.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'Bespoke Walk-In Dressing Suite'
);

const DEFAULT_EXTERIOR_TOUR_LABELS = [
  'Exterior & Facade',
  'Grand Living Salon',
  "Chef's Kitchen",
  'Formal Dining Room',
  'Primary Bedroom Suite',
  'Guest Bedroom Suite',
  'Architectural Foyer',
  'Luxury Spa Bathroom',
  'Private Study & Lounge',
  'Terrace & Grounds',
];

const DEFAULT_PENTHOUSE_TOUR_LABELS = [
  'Signature Residence Salon',
  "Chef's Kitchen",
  'Formal Dining Room',
  'Primary Bedroom Suite',
  'Guest Bedroom Suite',
  'Architectural Foyer',
  'Luxury Spa Bathroom',
  'Private Study & Lounge',
  'Entertaining Salon',
  'Private Terrace & Views',
];

export function isPenthouseTitle(title: string): boolean {
  return /penthouse|loft|duplex|lateral|suite|apartment|sky|tower/i.test(title);
}

export function inferArchitecturalTheme(
  title: string,
  location: string,
  description = ''
): ArchitecturalTheme {
  const combined = `${title} ${location} ${description}`.toLowerCase();
  if (
    /aspen|jackson hole|teton|malibu|montecito|hampton|cottage|cabin|lodge|chalet|beach house|shingle|bluff|surf|oceanfront|coastal/i.test(
      combined
    ) &&
    !/glass pavilion|glass villa|contemporary glass|desert modern|modernist/i.test(
      combined
    )
  ) {
    return 'coastalAlpine';
  }
  if (
    /grade i|grade ii|georgian|cotswold|mayfair|belgravia|knightsbridge|kensington|chelsea|hampstead|marylebone|richmond|surrey|edinburgh|bath|henley|ascot|rectory|manor|townhouse|brownstone|heritage|colonial|tudor|palladian|chateau|french|beaux-arts|greek revival|garden district|main line|fieldstone|mediterranean|spanish revival|hacienda|stucco|mews/i.test(
      combined
    ) &&
    !/contemporary glass|modernist|glass villa|glass pavilion/i.test(combined)
  ) {
    return 'classic';
  }
  return 'modern';
}

function pickUniqueFromPool(
  pool: string[],
  used: Set<string>,
  seedIndex: number,
  salt: number
): string | null {
  if (pool.length === 0) return null;
  const start = (seedIndex * 3 + salt * 5) % pool.length;
  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[(start + i) % pool.length];
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
  return null;
}

/**
 * Builds a cohesive 10-photo room-by-room architectural tour strictly matched
 * to the property's aesthetic theme (compatible with firestore.rules max 10 items).
 */
export function buildStyleMatchedGallery(
  coverPhoto: string,
  theme: ArchitecturalTheme,
  isPenthouseCover: boolean,
  seedIndex: number
): string[] {
  const pools = STYLE_ROOM_GALLERIES[theme];
  const used = new Set<string>([coverPhoto]);
  const gallery: string[] = [coverPhoto];

  const roomSequence: (keyof StyleRoomPools)[] = isPenthouseCover
    ? [
        'kitchen',
        'dining',
        'primaryBedroom',
        'guestSuite',
        'foyerStair',
        'spaBath',
        'loungeStudy',
        'secondaryLiving',
        'outdoorTerrace',
      ]
    : [
        'living',
        'kitchen',
        'dining',
        'primaryBedroom',
        'guestSuite',
        'foyerStair',
        'spaBath',
        'loungeStudy',
        'outdoorTerrace',
      ];

  roomSequence.forEach((roomKey, slotIdx) => {
    const picked = pickUniqueFromPool(pools[roomKey], used, seedIndex, slotIdx + 1);
    if (picked) {
      gallery.push(picked);
    }
  });

  // Backfill if any slot collided with the cover photo so we always hit 10 distinct photos
  const fallbackOrder: (keyof StyleRoomPools)[] = [
    'secondaryLiving',
    'living',
    'loungeStudy',
    'outdoorTerrace',
    'primaryBedroom',
    'kitchen',
    'dining',
  ];
  for (const fbKey of fallbackOrder) {
    if (gallery.length >= 10) break;
    const picked = pickUniqueFromPool(pools[fbKey], used, seedIndex, gallery.length + 7);
    if (picked) {
      gallery.push(picked);
    }
  }

  return gallery.slice(0, 10);
}

/**
 * Returns the room tour label for any photo in a property's gallery.
 */
export function getPhotoRoomLabel(
  photoUrl: string,
  index: number,
  propertyTitle: string
): string {
  const penthouse = isPenthouseTitle(propertyTitle);
  if (index === 0) {
    return penthouse ? 'Signature Residence Salon' : 'Exterior & Facade';
  }
  const exact = PHOTO_ROOM_CAPTION_MAP.get(photoUrl);
  if (exact) return exact;
  const fallbackList = penthouse
    ? DEFAULT_PENTHOUSE_TOUR_LABELS
    : DEFAULT_EXTERIOR_TOUR_LABELS;
  return fallbackList[index % fallbackList.length];
}
