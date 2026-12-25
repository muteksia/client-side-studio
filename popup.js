const inputURLElement = document.getElementById("url");
const inputHTMLElement = document.getElementById("html");
const inputCSSElement = document.getElementById("css");
const inputJSElement = document.getElementById("js");
const saveButtonElement = document.getElementById("save");

chrome.storage.local.get(["savedData"], (result) => {
  if(result.savedData === undefined) return;
  const data = result.savedData;
  inputURLElement.value = data.url ?? "";
  inputHTMLElement.value = data.html ?? "";
  inputCSSElement.value = data.css ?? "";
  inputJSElement.value = data.js ?? "";
});

saveButtonElement.addEventListener("click", () => {
  const data = {
    url: inputURLElement.value,
    html: inputHTMLElement.value,
    css: inputCSSElement.value,
    js: inputJSElement.value
  };

  chrome.storage.local.set({savedData: data}, () => {
    alert("Saved!");
  });
});