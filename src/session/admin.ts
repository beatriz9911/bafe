/** ID para conferir a bateria: libera todos os testes, sem esperas, e não registra nem envia resultados. */
const ADMIN_ID = "admin";

export const isAdmin = (participant: string) => participant.trim().toLowerCase() === ADMIN_ID;
