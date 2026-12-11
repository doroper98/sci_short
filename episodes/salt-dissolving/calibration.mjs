// 모형의 빠르기 맞춤(tools/calibrate.mjs 로 찾은 값). nu 는 균형(balance)에서 포화가 실온 36 g / 물 100 g(이온쌍 1 : 물 분자 9.0) 근처가 되게.
// hookNu 는 첫 2초의 빨리 감기(물이 아주 많은 곳 — 포화와 무관).
export const CAL = {nu: 0.00575, balSteps: 7000, hookNu: 0.01};
