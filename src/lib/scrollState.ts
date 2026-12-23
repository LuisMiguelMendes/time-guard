/**
 * Estado compartilhado (fora do React) entre o ScrollTrigger da landing
 * e a câmera da cena 3D. Mutável de propósito: é lido a cada frame.
 */
export const scrollState = { progress: 0 }
