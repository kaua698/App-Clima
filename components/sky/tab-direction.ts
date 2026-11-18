// Lado de onde a próxima tela entra: 1 = da direita (aba à frente), -1 = da esquerda
let direction: 1 | -1 = 1;

export function setTabDirection(d: 1 | -1) {
  direction = d;
}

export function getTabDirection(): 1 | -1 {
  return direction;
}
