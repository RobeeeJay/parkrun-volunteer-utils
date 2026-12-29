const form = document.getElementById("fetch-form");
const fetchButton = document.getElementById("fetch");
const fetchUrl = document.getElementById("url");
const statusText = document.getElementById("status");
const emptyState = document.getElementById("empty");
const results = document.getElementById("results");
const groups = document.getElementById("groups");
const copyButton = document.getElementById("copy");
const printButton = document.getElementById("print");
let milestoneText = "";

function setStatus(state, message) {
  statusText.dataset.state = state;
  statusText.textContent = message;
  fetchButton.disabled = state === "busy";
}

// Names come from a web page, so everything goes in as text and never as HTML.
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function runnerRow(runner) {
  const row = element("li", "runner");
  const badge = element("span", "badge", runner.target);
  badge.dataset.club = runner.target;

  const who = element("div", "who");
  who.append(
    element("span", "name", runner.name),
    element("span", "category", `${runner.gender} ${runner.ageGroup}`)
  );

  row.append(
    badge,
    who,
    element(
      "span",
      "tally",
      `Runs ${runner.runs}, volunteered ${runner.volunteers}`
    )
  );
  return row;
}

function group(title, note, runners) {
  const section = element("section", "group");
  const list = element("ol");
  list.append(...runners.map(runnerRow));
  section.append(element("h2", "", title), element("p", "note", note), list);
  return section;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (fetchButton.disabled) return;
  setStatus("busy", "Getting the latest results...");
  window.electronAPI.fetchMilestones(fetchUrl.value.trim());
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(milestoneText);
    setStatus("done", "Copied the list to your clipboard.");
  } catch (err) {
    setStatus("error", "Oops! The list couldn't be copied.");
  }
});

printButton.addEventListener("click", () => window.print());

window.electronAPI.onUpdateResultsUrl((event, value) => {
  fetchUrl.value = value;
});

window.electronAPI.onFetchError((event, message) => {
  setStatus("error", message);
});

window.electronAPI.onMilestones((event, { date, finishers, runners, text }) => {
  milestoneText = text;

  const day = new Date(date).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  document.getElementById("results-title").textContent = `Milestones for ${day}`;
  document.getElementById("results-summary").textContent = runners.length
    ? `${runners.length} possible from ${finishers} finishers last time`
    : `None of the ${finishers} finishers last time are one away from a milestone`;

  const running = runners.filter((runner) => !runner.volunteering);
  const volunteering = runners.filter((runner) => runner.volunteering);
  groups.replaceChildren();
  if (running.length)
    groups.append(
      group("Running", "If they run next Saturday, this will be their...", running)
    );
  if (volunteering.length)
    groups.append(
      group(
        "Volunteering",
        "Possibly, if they volunteer next. Worth checking with them first.",
        volunteering
      )
    );

  emptyState.hidden = true;
  results.hidden = false;
  setStatus("done", "Finished getting milestones.");
});
