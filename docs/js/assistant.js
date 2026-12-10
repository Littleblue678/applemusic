/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-10
   功能：AI 音乐助手——对话式按心情推荐专辑（调用 /api/llm/recommend）
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';
  var wangye_pending = false;

  function wangye_albumCards(list) {
    if (!list || !list.length) return '';
    return '<div class="wangye_ai_albums">' + list.map(function (a) {
      return '<a class="wangye_ai_album" href="detail.html?id=' + a.id + '">' +
        '<img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async">' +
        '<div class="wangye_ai_album_name">' + wangye.escape(a.title) + '</div>' +
        '<div class="wangye_ai_album_sub">' + wangye.escape(a.artist) + '</div></a>';
    }).join('') + '</div>';
  }

  function wangye_scrollBottom() {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  }

  function wangye_addMsg(role, html) {
    var wangye_chat = document.getElementById('wangye_chat');
    var wangye_msg = document.createElement('div');
    wangye_msg.className = 'wangye_msg wangye_msg--' + role;
    var wangye_bubble = document.createElement('div');
    wangye_bubble.className = 'wangye_msg_bubble';
    wangye_bubble.innerHTML = html;
    wangye_msg.appendChild(wangye_bubble);
    wangye_chat.appendChild(wangye_msg);
    wangye_scrollBottom();
    return wangye_msg;
  }

  function wangye_addUser(text) {
    var wangye_chat = document.getElementById('wangye_chat');
    var wangye_msg = document.createElement('div');
    wangye_msg.className = 'wangye_msg wangye_msg--user';
    var wangye_bubble = document.createElement('div');
    wangye_bubble.className = 'wangye_msg_bubble';
    wangye_bubble.textContent = text;
    wangye_msg.appendChild(wangye_bubble);
    wangye_chat.appendChild(wangye_msg);
    wangye_scrollBottom();
  }

  function wangye_typing() {
    var wangye_chat = document.getElementById('wangye_chat');
    var wangye_msg = document.createElement('div');
    wangye_msg.className = 'wangye_msg wangye_msg--ai';
    wangye_msg.innerHTML = '<div class="wangye_msg_bubble"><span class="wangye_chat_typing"><i></i><i></i><i></i></span></div>';
    wangye_chat.appendChild(wangye_msg);
    wangye_scrollBottom();
    return wangye_msg;
  }

  function wangye_send(text) {
    var wangye_kw = String(text || '').trim();
    if (!wangye_kw || wangye_pending) return;
    var wangye_input = document.getElementById('wangye_chat_input');
    var wangye_btn = document.getElementById('wangye_chat_send');
    wangye_input.value = '';
    wangye_addUser(wangye_kw);
    var wangye_tip = wangye_typing();
    wangye_pending = true;
    wangye_btn.disabled = true;
    wangye.request('/llm/recommend', { method: 'POST', body: { mood: wangye_kw } }).then(function (res) {
      wangye_pending = false;
      wangye_btn.disabled = false;
      wangye_tip.remove();
      if (res.code !== 0) {
        wangye_addMsg('ai', wangye.escape(res.message || '推荐失败，请稍后再试'));
        return;
      }
      wangye_addMsg('ai', '<div>' + wangye.escape(res.data.reply) + '</div>' + wangye_albumCards(res.data.list));
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye_addMsg('ai', '你好，我是 Apple Music 的音乐助手。说说你现在的心情或场景，我会从曲库里挑几张专辑给你；也可以点下面的快捷短语试试。');
    document.getElementById('wangye_chat_send').addEventListener('click', function () {
      wangye_send(document.getElementById('wangye_chat_input').value);
    });
    document.getElementById('wangye_chat_input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') wangye_send(e.target.value);
    });
    document.querySelectorAll('.wangye_chat_chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        wangye_send(chip.textContent.trim());
      });
    });
    // 从广播页“按心情收听”带入心情
    var wangye_mood = wangye.param('mood');
    if (wangye_mood) {
      document.getElementById('wangye_chat_input').value = wangye_mood;
      wangye_send(wangye_mood);
    }
  });
})();
