/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-07
   功能：登录 / 注册页脚本——表单校验、调用接口、保存登录态
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';

  function wangye_back() {
    var back = wangye.param('back');
    return back ? decodeURIComponent(back) : 'index.html';
  }

  function wangye_showErr(id, msg) {
    var el = document.getElementById(id);
    if (el) el.textContent = msg || '';
  }

  function wangye_bindLogin() {
    var form = document.getElementById('wangye_login_form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var username = document.getElementById('wangye_username').value.trim();
      var password = document.getElementById('wangye_password').value;
      if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return wangye_showErr('wangye_login_err', '用户名需为 3-16 位字母、数字或下划线');
      if (password.length < 6) return wangye_showErr('wangye_login_err', '密码至少 6 位');
      wangye_showErr('wangye_login_err', '');
      var btn = document.getElementById('wangye_login_submit');
      btn.disabled = true;
      btn.textContent = '登录中…';
      wangye.request('/user/login', { method: 'POST', body: { username: username, password: password }, redirect: false }).then(function (res) {
        btn.disabled = false;
        btn.textContent = '登录';
        if (res.code !== 0) return wangye_showErr('wangye_login_err', res.message);
        wangye.setAuth(res.data.token, res.data.user);
        wangye.toast('登录成功');
        setTimeout(function () { location.href = wangye_back(); }, 400);
      });
    });
  }

  function wangye_bindRegister() {
    var form = document.getElementById('wangye_register_form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var username = document.getElementById('wangye_reg_username').value.trim();
      var nickname = document.getElementById('wangye_reg_nickname').value.trim();
      var password = document.getElementById('wangye_reg_password').value;
      var confirm = document.getElementById('wangye_reg_confirm').value;
      if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return wangye_showErr('wangye_reg_err', '用户名需为 3-16 位字母、数字或下划线');
      if (password.length < 6) return wangye_showErr('wangye_reg_err', '密码至少 6 位');
      if (password !== confirm) return wangye_showErr('wangye_reg_err', '两次输入的密码不一致');
      wangye_showErr('wangye_reg_err', '');
      var btn = document.getElementById('wangye_reg_submit');
      btn.disabled = true;
      btn.textContent = '注册中…';
      wangye.request('/user/register', { method: 'POST', body: { username: username, nickname: nickname || username, password: password }, redirect: false }).then(function (res) {
        btn.disabled = false;
        btn.textContent = '注册并登录';
        if (res.code !== 0) return wangye_showErr('wangye_reg_err', res.message);
        wangye.setAuth(res.data.token, res.data.user);
        wangye.toast('注册成功');
        setTimeout(function () { location.href = 'index.html'; }, 400);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye_bindLogin();
    wangye_bindRegister();
  });
})();
