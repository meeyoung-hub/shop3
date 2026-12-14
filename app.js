const productList = document.querySelector("#product-list");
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
  const card = document.createElement("article");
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
  card.append(visual, details);
  return card;
}

async function loadProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      throw new Error(`상품 요청 실패: ${response.status}`);
    }
    const products = await response.json();
    productList.replaceChildren(...products.map(createProductCard));
    if (products.length === 0) {
      productList.textContent = "아직 준비된 상품이 없어요.";
    }
  } catch (error) {
    console.error("상품을 불러오지 못했습니다.", error);
    productList.textContent = "상품을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
}

loadProducts();
