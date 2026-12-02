// 데모: 원래는 Payple 결제 스크립트가 카드 인증 창을 띄움 → 실제 결제 없이 성공으로 돌려주는 흉내
window.PaypleCpayAuthCheck = function (options) {
  var ok = window.confirm('포트폴리오 데모 결제입니다.\n실제 결제 없이 카드 결제 완료로 처리하시겠습니까?');
  setTimeout(function () {
    if (!options || typeof options.callbackFunction !== 'function') return;
    options.callbackFunction(ok
      ? { PCD_PAY_RST: 'success', PCD_PAY_MSG: '데모 카드 인증 성공', PCD_AUTH_KEY: 'demo', PCD_PAY_REQKEY: 'demo', PCD_PAY_TYPE: 'card', PCD_PAYER_ID: 'demo', PCD_PAY_COFURL: 'demo' }
      : { PCD_PAY_RST: 'close', PCD_PAY_MSG: '결제를 취소했습니다.' });
  }, 300);
};
