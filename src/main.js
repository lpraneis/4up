import { fourUp } from "./pdf.js";

const drop = document.querySelector("#drop");
const input = document.querySelector("input[hidden]");
const duplex = document.querySelector("#duplex");

// Change modes without navigating when query parameters are present.
function changeMode(e) {
  e.preventDefault();
  history.pushState({}, "", e.target.href)
  showMode();
  return false;
}

for (const link of document.querySelectorAll('a.change-modes')) {
  link.onclick = changeMode;
}

function showMode() {
  const two = location.hash === "#two";
  document.querySelector("#single").hidden = two;
  duplex.hidden = !two;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === (two ? "#two" : "#one")) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

window.addEventListener("hashchange", showMode);
showMode();

duplex.onsubmit = event => {
  event.preventDefault();
  convert(duplex.elements.front.files[0], duplex.elements.back.files[0]);
};
duplex.onchange = ({ target }) => {
  target.previousElementSibling.textContent = target.files[0]?.name || "Choose PDF";
  duplex.querySelector("[role=status]").textContent = "";
};

drop.onclick = () => input.click();
input.onchange = () => {
  convert(input.files[0]);
  input.value = "";
};
drop.ondragover = event => {
  event.preventDefault();
  drop.classList.add("drag");
};
drop.ondragleave = () => drop.classList.remove("drag");
drop.ondrop = event => {
  event.preventDefault();
  drop.classList.remove("drag");
  convert(event.dataTransfer.files[0]);
};

async function convert(file, back) {
  const button = back ? duplex.querySelector("button") : drop;
  const status = back ? duplex.querySelector("[role=status]") : document.querySelector("#status");
  if (!file || button.disabled) return;
  button.disabled = true;
  status.textContent = "Preparing PDF…";

  try {
    const bytes = await fourUp(file, back);
    const suffix = back ? "-4up-duplex.pdf" : "-4up.pdf";
    const link = document.createElement("a");
    link.download = file.name.replace(/\.pdf$/i, "") + suffix;
    link.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    status.textContent = "Downloading " + link.download;
  } catch (error) {
    console.error(error);
    status.textContent = error instanceof RangeError ? error.message : "Couldn’t convert this file. Choose a valid, unlocked PDF.";
  } finally {
    button.disabled = false;
  }
}
