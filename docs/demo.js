const el = (id) => document.getElementById(id);
const taken = new Set([1, 3, 4, 6, 8, 9, 12, 14, 15, 17, 20, 21, 23, 24]);
let bay = 18,
  phase = 0,
  timer,
  token = "";
const nameOf = (i) =>
  "ABCD"[Math.floor((i - 1) / 6)] + "0" + (((i - 1) % 6) + 1);
const spaces = Array.from({ length: 24 }, (_, j) => {
  const b = document.createElement("button"),
    i = j + 1;
  b.textContent = nameOf(i);
  b.onclick = () => {
    bay = i;
    render();
  };
  el("bays").append(b);
  return b;
});
function render() {
  const row = Math.floor((bay - 1) / 6),
    col = (bay - 1) % 6,
    name = nameOf(bay);
  spaces.forEach((b, j) => {
    const parked = taken.has(j + 1) || (phase === 2 && j + 1 === bay);
    b.disabled = phase !== 0 || parked;
    b.classList.toggle("taken", parked);
    b.setAttribute("aria-pressed", String(j + 1 === bay));
    b.setAttribute(
      "aria-label",
      nameOf(j + 1) + (parked ? " parked" : " available"),
    );
  });
  el("free").textContent = (phase === 2 ? 9 : 10) + " / 24 free";
  el("way").textContent =
    name +
    " · " +
    (row < 2 ? "First" : "Second") +
    " aisle · " +
    (row % 2 ? "Right" : "Left");
  el("route").setAttribute(
    "d",
    "M0 100H18V" +
      (row < 2 ? 100 : 300) +
      "H" +
      (84 + col * 92) +
      "V" +
      [78, 122, 278, 322][row],
  );
  el("phase").textContent = [
    "01 / Entry",
    "02 / Reading plate",
    "03 / Parked",
    "04 / Exit",
  ][phase];
  el("advance").textContent = [
    "Scan plate & enter →",
    "Checking frames…",
    "Match plate & exit →",
    "Start another visit ↺",
  ][phase];
  el("advance").disabled = phase === 1;
  el("minutes").disabled = phase === 3;
  el("plate").classList.toggle("reading", phase === 1);
  el("receipt").hidden = phase !== 3;
  const min = Number(el("minutes").value),
    hours = Math.ceil(Math.max(0, min - 15) / 60),
    total = "$" + (hours * 3.5).toFixed(2);
  el("duration").textContent = Math.floor(min / 60) + "h " + (min % 60) + "m";
  el("fee").textContent = total;
  el("math").textContent =
    hours + " started " + (hours === 1 ? "hour" : "hours") + " × $3.50";
  if (phase === 3) {
    el("receipt").href =
      "data:text/plain;charset=utf-8," +
      encodeURIComponent(
        [
          "AISLEPARK • SIMULATION ONLY",
          "No payment was taken.",
          "Ticket " + token,
          "Bay " + name,
          "Plate AP2048",
          "Duration " + min + " minutes",
          "15 free minutes, then $3.50 per started hour",
          "Total USD " + total,
        ].join("\n"),
      );
  }
}
function reset() {
  clearInterval(timer);
  phase = 0;
  bay = 18;
  el("minutes").value = "76";
  el("plate").textContent = "AP 2048";
  el("notice").textContent =
    "Three simulated frames will be checked before entry.";
  render();
}
el("minutes").oninput = render;
el("reset").onclick = reset;
el("advance").onclick = () => {
  if (phase === 3) return reset();
  if (phase === 2) {
    phase = 3;
    el("notice").textContent =
      "AP2048 matched. " + nameOf(bay) + " is free again. No payment taken.";
    render();
    return;
  }
  if (phase !== 0) return;
  phase = 1;
  let frame = 0;
  el("notice").textContent = "Simulated read · Frame 1 of 3";
  render();
  timer = setInterval(() => {
    frame++;
    if (frame < 3) {
      el("notice").textContent =
        "Simulated read · Frame " + (frame + 1) + " of 3";
      return;
    }
    clearInterval(timer);
    phase = 2;
    token = crypto.randomUUID().slice(0, 8).toUpperCase();
    el("notice").textContent =
      "3 frames agree · Ticket " +
      token +
      " issued for " +
      nameOf(bay) +
      ". Adjust the stay below.";
    render();
  }, 450);
};
render();
const theme = el("theme");
theme.onclick = () => {
  const light = document.body.classList.toggle("light");
  theme.textContent = light ? "Dark" : "Light";
  theme.setAttribute("aria-pressed", String(light));
};

const assumptions = el("assumptions");
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
function estimate() {
  const fields = ["hours", "gross", "saving", "payback", "roi"];
  const link = el("brief");
  if (!assumptions.checkValidity()) {
    el("net").textContent = "Check inputs";
    fields.forEach((id) => (el(id).textContent = "—"));
    link.hidden = true;
    link.removeAttribute("href");
    return;
  }
  const inputs = Array.from(assumptions.querySelectorAll("input"));
  const [visits, seconds, wage, share, monthly, setup] = inputs.map(
    (i) => i.valueAsNumber,
  );
  const hours = (visits * seconds) / 3600;
  const gross = (hours * wage * share) / 100;
  const saving = Math.round((gross - monthly) * 100) / 100;
  const cost = setup + 12 * monthly;
  const net = saving * 12 - setup;
  const results = [
    hours.toFixed(1),
    dollars.format(gross),
    dollars.format(saving),
    setup === 0
      ? "No setup cost"
      : saving <= 0
        ? "No payback"
        : Math.ceil(setup / saving) + " months",
    cost > 0 ? ((100 * net) / cost).toFixed(1) + "%" : "Undefined",
  ];
  el("net").textContent = dollars.format(net);
  fields.forEach((id, i) => (el(id).textContent = results[i]));
  const lines = [
    "Aislepark | Single-site pilot brief",
    "Planning assumptions in USD. No quote or guarantee.",
    ...inputs.map((i) => i.labels[0].textContent.trim() + " = " + i.value),
    "",
    ...fields.map(
      (id) =>
        el(id).previousElementSibling.textContent + " = " + el(id).textContent,
    ),
    "First-year net = " + el("net").textContent,
    "",
    "Pilot checklist",
    "1. Agree on privacy notices, access and deletion before recording.",
    "2. Measure current handling time, labor costs and manual corrections.",
    "3. Run one lane in observation mode with payments and gate activation disabled.",
    "4. Compare day and night reads, false matches, rejections and fees with staff records.",
    "5. Recalculate using measured results and actual equipment quotes. Review emergency procedures with the installer before rollout.",
  ];
  link.href =
    "data:text/plain;charset=utf-8," + encodeURIComponent(lines.join("\n"));
  link.hidden = false;
}
assumptions.oninput = estimate;
assumptions.onreset = () => setTimeout(estimate, 0);
assumptions.onsubmit = (e) => e.preventDefault();
estimate();
