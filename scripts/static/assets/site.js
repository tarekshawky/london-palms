(function () {
  var ar = document.documentElement.lang === "ar";
  var button = document.querySelector('[aria-controls="mobile-nav"]');
  var menu = document.getElementById("mobile-nav");
  if (button && menu) {
    button.addEventListener("click", function () {
      menu.hidden = !menu.hidden;
      button.setAttribute("aria-expanded", String(!menu.hidden));
      button.querySelector(".icon").textContent = menu.hidden ? "menu" : "close";
    });
  }

  var text = ar
    ? { sending: "جارٍ الإرسال…", done: "شكراً لكم. سيرد عليكم فريقنا في لندن قريباً.", invalid: "يرجى التأكد من الاسم والبريد الإلكتروني ثم إعادة الإرسال.", rate: "لقد أرسلتم عدة طلبات. يرجى الاتصال بنا أو المحاولة بعد بضع دقائق.", failed: "تعذّر إرسال الرسالة. يرجى الاتصال بنا أو مراسلتنا بالبريد الإلكتروني." }
    : { sending: "Sending…", done: "Thank you. Our London team will reply shortly.", invalid: "Please check your name and email address, then send again.", rate: "You have sent several requests. Please call us, or try again in a few minutes.", failed: "Your message could not be sent. Please call or email us instead." };

  function note(className, role, message) {
    var p = document.createElement("p");
    p.className = className;
    p.setAttribute("role", role);
    p.textContent = message;
    return p;
  }

  document.querySelectorAll("form[data-contact]").forEach(function (form) {
    var send = form.querySelector("button");
    var label = send.textContent;
    var error;
    function fail(code) {
      if (error) error.remove();
      error = note("text-body-sm text-error", "alert", text[code] || text.failed);
      send.parentNode.appendChild(error);
      send.disabled = false;
      send.textContent = label;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (error) error.remove();
      send.disabled = true;
      send.textContent = text.sending;
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (r.ok) form.replaceWith(note("rise rounded-base bg-gold-soft p-4 text-title-md text-on-gold-soft", "status", text.done));
          else fail(r.error);
        })
        .catch(function () { fail("failed"); });
    });
  });
})();
