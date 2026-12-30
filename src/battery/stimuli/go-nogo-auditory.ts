const parse = (text: string) => text.trim().split(/\s+/);

/** Palavra que NÃO deve ser respondida. O documento do protocolo usa "não"; o teste em uso adotou "sim". */
export const NO_GO_WORD = "sim";

export const TRAINING = parse(`
  luz mao pao sim chao sim pe mar rei sou
  lar sim faz dor cor sol nos bom sim sim
`);

/** 200 primeiros itens da ordem definida no protocolo (o documento lista 300). */
export const OFFICIAL = parse(`
  sim chao dor sol mar cor luz faz lar nos
  vem pe rei sou pao bom vou sim mao um
  mal sim vos sim sim cor pe sim mar sou
  luz dor sol rei nos faz sim vos vou mao
  sim lar pao vem chao sim bom um sim sim
  sim mao dor mar sol vou lar nos luz cor
  faz sou pe pao sim chao rei bom sim sim
  um sim sim vos vem sim sim sim vou luz
  mao pao sim chao sim pe mar rei sou lar
  sim faz dor cor sol nos bom sim sim um
  sim um vos sim sim sim pao luz lar dor
  cor mar sol faz mao sim vou chao sim nos
  bom sou pe sim vem sim rei sim um sim
  sim sim pao vou luz dor mao lar cor sim
  sol mar nos faz sim pe bom chao sim sou
  rei sim sim vem sim sim sim um sim vos
  sim sim sim pao dor luz mao vou lar cor
  sol mar faz nos sim pe bom sim chao sou
  rei sim sim vem sim um vos sim sim sim
  pao luz mao vou dor lar cor sol mar faz
`);
