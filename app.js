import { filterProducts } from "./search.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const search = document.querySelector("#search");
const reset = document.querySelector("#reset");
const illustrations = {
  P01: { image: "./images/mug.png", color: "peach", label: "COZY MOMENTS" },
  P02: { image: "./images/ecobag.png", color: "yellow", label: "LIGHT & EASY" },
  P03: { image: "./images/note.png", color: "green", label: "LITTLE IDEAS" },
};

function createProductCard(product, index) {
  const illustration = illustrations[product.id] ?? {
    icon: "✳",
    color: "peach",
    label: "EVERYDAY FAVORITE",
  };
  const card = document.createElement("li");
  card.className = "product-card";

  const visual = document.createElement("div");
  visual.className = `product-visual ${illustration.color}`;
  visual.setAttribute("aria-hidden", "true");

  const visualLabel = document.createElement("span");
  visualLabel.className = "visual-label";
  visualLabel.textContent = illustration.label;
  const picture = document.createElement(illustration.image ? "img" : "span");
  if (illustration.image) {
    picture.className = "product-image";
    picture.src = illustration.image;
    picture.alt = "";
  } else {
    picture.className = "product-icon";
    picture.textContent = illustration.icon;
  }
  const visualNumber = document.createElement("span");
  visualNumber.className = "visual-number";
  visualNumber.textContent = String(index + 1).padStart(2, "0");
  visual.append(visualLabel, picture, visualNumber);

  const details = document.createElement("div");
  details.className = "product-details";
  const name = document.createElement("h3");
  name.textContent = product.name;
  const price = document.createElement("p");
  price.textContent = `${product.price.toLocaleString("ko-KR")}원`;
  details.append(name, price);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "product-button";
  button.textContent = `${product.name} 담기`;
  card.append(visual, details, button);
  return card;
}

async function loadProducts() {
  message.textContent = "상품을 불러오고 있어요.";
  search.disabled = true;
  reset.disabled = true;
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      message.textContent = `상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`;
      console.error(message.textContent);
      return;
    }
    const products = await response.json();
    if (!Array.isArray(products)) {
      message.textContent = "상품 데이터 형식이 올바르지 않습니다.";
      console.error(message.textContent);
      return;
    }
    const validProducts = products.filter(
      (product) => product != null && Number.isInteger(product.price) && product.price >= 0,
    );
    const renderProducts = (items) => {
      productList.replaceChildren(...items.map(createProductCard));
    };
    renderProducts(validProducts);
    message.textContent = validProducts.length === 0 ? "등록된 상품이 없습니다." : "";
    search.addEventListener("input", () => {
      const results = filterProducts(validProducts, search.value);
      renderProducts(results);
      message.textContent = results.length === 0
        ? "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요."
        : "";
    });
    reset.addEventListener("click", () => {
      search.value = "";
      message.textContent = "";
      renderProducts(validProducts);
    });
    search.disabled = false;
    reset.disabled = false;
  } catch (error) {
    console.error("상품을 불러오지 못했습니다.", error);
    message.textContent = "상품 데이터를 불러오지 못했습니다.";
  }
}

loadProducts();
