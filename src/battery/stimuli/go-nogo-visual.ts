/** G = Go (azul), N = No-Go (laranja). Uma letra por estímulo, em grupos de 10. */
const parse = (text: string) => text.replace(/\s/g, "").split("") as ("G" | "N")[];

export const TRAINING = parse(`
  GGGNGGGNGG GNGGNGGGGG
`);

/** 200 primeiros itens da ordem definida no protocolo (o documento lista 300). */
export const OFFICIAL = parse(`
  GGGGNGNGGN GGGGGGNGGG GNGGGGGGNG GGGGNGGGNG GGNGNNGNGG
  GGGNGGGGGG GGGNGGNNNG GGNGGGNGGG NGGNGGGGGN GGGGNNGNGG
  NNGGGGGGNG GGNGGGGGNG NGNGGNNGGG GGGGGNGGNG GNGNNGGGGG
  NGGGGGNGGG NGGGNGGGGN GGGGGGNGNN GGNGNGGNGG GGGGNNNGGG
`);
