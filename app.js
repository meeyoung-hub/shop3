import { filterProducts } from "./search.js";
import { addItem, removeItem, summarize, MIN_QTY, MAX_QTY } from "./cart.js";
import { saveCart, loadCart } from "./storage.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const count = document.querySelector("#count");
const search = document.querySelector("#search");
const reset = document.querySelector("#reset");
const cartList = document.querySelector("#cart");
const summary = document.querySelector("#summary");
const emptyCartMessage = document.createElement("p");
emptyCartMessage.textContent = "장바구니가 비어 있습니다.";
cartList.before(emptyCartMessage);
const state = { cart: [] };
const productsById = new Map();
let cartErrorMessage = "";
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
  button.addEventListener("click", () => update(() => addItem(state.cart, product.id)));
  card.append(visual, details, button);
  return card;
}

function renderCart() {
  const amounts = summarize(state.cart, [...productsById.values()]);
  summary.textContent = `소계 ${amounts.subtotal.toLocaleString("ko-KR")}원 · 배송비 ${amounts.shipping.toLocaleString("ko-KR")}원 · 합계 ${amounts.payable.toLocaleString("ko-KR")}원`;
  emptyCartMessage.hidden = state.cart.length !== 0;
  const existingRows = [...cartList.children];
  if (existingRows.length === state.cart.length &&
      state.cart.every((item, index) => existingRows[index].dataset.productId === String(item.productId))) {
    state.cart.forEach((item, index) => {
      existingRows[index].querySelector("input").value = String(item.quantity);
    });
    return;
  }

  const rows = state.cart.map((item, index) => {
    const product = productsById.get(item.productId);
    const row = document.createElement("li");
    row.dataset.productId = item.productId;
    const details = document.createElement("span");
    details.textContent = `${product.name} ${product.price.toLocaleString("ko-KR")}원 `;
    const label = document.createElement("label");
    label.htmlFor = `cart-quantity-${index}`;
    label.textContent = `${product.name} 수량`;
    const input = document.createElement("input");
    input.id = label.htmlFor;
    input.type = "number";
    input.min = String(MIN_QTY);
    input.max = String(MAX_QTY);
    input.step = "1";
    input.value = String(item.quantity);
    input.addEventListener("input", clearCartError);
    input.addEventListener("change", () =>
      update(() => state.cart.map((entry) =>
        entry.productId === item.productId
          ? { ...entry, quantity: parseInt(input.value, 10) }
          : entry,
      )),
    );
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${product.name} 삭제`;
    button.addEventListener("click", () => update(() => removeItem(state.cart, item.productId)));
    row.append(details, label, input, button);
    return row;
  });
  cartList.replaceChildren(...rows);
}

function clearCartError() {
  if (cartErrorMessage && message.textContent === cartErrorMessage) {
    message.textContent = "";
  }
  cartErrorMessage = "";
}

function update(change) {
  try {
    state.cart = change();
    clearCartError();
    try {
      saveCart(localStorage, state.cart);
    } catch (error) {
      console.error("장바구니를 저장하지 못했습니다.", error);
      cartErrorMessage = "장바구니를 저장하지 못했습니다.";
      message.textContent = cartErrorMessage;
    }
  } catch (error) {
    if (error instanceof RangeError) {
      cartErrorMessage = `${error.message} (${MIN_QTY}~${MAX_QTY} 사이의 정수만 입력할 수 있습니다)`;
    } else {
      console.error("장바구니를 변경하지 못했습니다.", error);
      cartErrorMessage = "장바구니를 변경하지 못했습니다.";
    }
    message.textContent = cartErrorMessage;
  }
  renderCart();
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
    for (const product of validProducts) {
      productsById.set(product.id, product);
    }
    const { cart, warning } = loadCart(localStorage, validProducts);
    state.cart = cart;
    renderCart();
    const renderProducts = (items) => {
      productList.replaceChildren(...items.map(createProductCard));
      count.textContent = `상품 ${items.length}개`;
    };
    renderProducts(validProducts);
    message.textContent = warning || (validProducts.length === 0 ? "등록된 상품이 없습니다." : "");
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

renderCart();
loadProducts();
