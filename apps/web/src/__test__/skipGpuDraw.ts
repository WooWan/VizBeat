// CI에는 GPU가 없어 스테이지 한 프레임에 0.5초 이상 걸린다. 장면 코드는 그대로 실행하고 픽셀만 그리지 않는다.
const skip = () => {};

Object.assign(WebGL2RenderingContext.prototype, {
  drawArrays: skip,
  drawArraysInstanced: skip,
  drawElements: skip,
  drawElementsInstanced: skip
});
