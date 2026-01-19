// DOM ELEMENTS
const recipesDiv = document.getElementById("recipes");
const sideNav = document.getElementById("sideNav");
const searchInput = document.getElementById("searchInput");
const popup = document.getElementById("popup");
const popupImg = document.getElementById("popupImg");
const popupTitle = document.getElementById("popupTitle");
const popupIngredients = document.getElementById("popupIngredients");
const popupInstructions = document.getElementById("popupInstructions");
const ytLink = document.getElementById("ytLink");
function showLoader() {
    recipesDiv.innerHTML = `
        <div class="loader">Loading recipes...</div>
    `;
}

function hideLoader() {
    const loader = document.querySelector(".loader");
    if (loader) loader.remove();
}

let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
let currentMeal = null;

/* ================= NAVBAR ================= */
function toggleMenu() {
    sideNav.style.right = sideNav.style.right === "0px" ? "-300px" : "0px";
}

/* ================= HOME – RANDOM INDIAN RECIPES ================= */
function loadHome() {
    recipesDiv.innerHTML = "";
    fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?a=Indian`)
        .then(r => r.json())
        .then(d => {
            let meals = d.meals.sort(() => 0.5 - Math.random()).slice(0, 6);
            meals.forEach(m => fetchRecipeDetails(m.idMeal, true));
        });
}

/* ================= FETCH FULL DETAILS ================= */
function fetchRecipeDetails(id, addViewBtn = false) {
    fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`)
        .then(r => r.json())
        .then(d => showCard(d.meals[0], addViewBtn));
}

/* ================= RECIPES – NAMES ONLY ================= */
function loadRecipes() {
    recipesDiv.innerHTML = "";
    fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?a=Indian`)
        .then(r => r.json())
        .then(d => {
            let meals = d.meals.slice(0,30);
            const grid = document.createElement("div");
            grid.style.display = "grid";
            grid.style.gridTemplateColumns = "repeat(5, 1fr)";
            grid.style.gap = "10px";

            meals.forEach(m => {
                const div = document.createElement("div");
                div.className = "recipe-card";
                div.style.height = "50px";
                div.style.display = "flex";
                div.style.alignItems = "center";
                div.style.justifyContent = "center";
                div.innerText = m.strMeal;
                grid.appendChild(div);
            });
            recipesDiv.appendChild(grid);
        });
    toggleMenu();
}

/* ================= CATEGORY ================= */
function shuffleArray(arr) {
    return arr.sort(() => Math.random() - 0.5);
}

function loadCategory(category) {
    recipesDiv.innerHTML = "";
    showLoader();

    // REAL categories
    if (category === "Breakfast" || category === "Dessert") {
        fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${category}`)
            .then(r => r.json())
            .then(d => {
                hideLoader();

                if (!d.meals) {
                    recipesDiv.innerHTML = `<p>No ${category} recipes found.</p>`;
                    return;
                }

                d.meals.forEach(m => fetchRecipeDetails(m.idMeal, true));
            })
            .catch(err => {
                hideLoader();
                recipesDiv.innerHTML = "<p>Error loading recipes.</p>";
                console.error(err);
            });
    }

    // Lunch & Dinner = same recipes, different order
    else if (category === "Lunch" || category === "Dinner") {

        Promise.all([
            fetch("https://www.themealdb.com/api/json/v1/1/search.php?s=").then(r => r.json()),
            fetch("https://www.themealdb.com/api/json/v1/1/filter.php?c=Breakfast").then(r => r.json()),
            fetch("https://www.themealdb.com/api/json/v1/1/filter.php?c=Dessert").then(r => r.json())
        ])
        .then(([allMeals, breakfast, dessert]) => {
            hideLoader();

            if (!allMeals.meals) {
                recipesDiv.innerHTML = "<p>No recipes found.</p>";
                return;
            }

            const excludeIds = new Set([
                ...(breakfast.meals || []).map(m => m.idMeal),
                ...(dessert.meals || []).map(m => m.idMeal)
            ]);

            let filteredMeals = allMeals.meals.filter(
                meal => !excludeIds.has(meal.idMeal)
            );

            // Different order for Lunch vs Dinner
            filteredMeals =
                category === "Lunch"
                    ? shuffleArray([...filteredMeals])
                    : shuffleArray([...filteredMeals]).reverse();

            filteredMeals.forEach(meal => showCard(meal, true));
        })
        .catch(err => {
            hideLoader();
            recipesDiv.innerHTML = "<p>Error loading recipes.</p>";
            console.error(err);
        });
    }

    toggleMenu();
}


/* ================= FAVORITES ================= */
function loadFavorites() {
    recipesDiv.innerHTML = "";
    favorites.forEach(m => showCard(m, true, true)); // small cards
    toggleMenu();
}

/* ================= SHOW CARD ================= */
function showCard(meal, addViewBtn = false, small = false) {
    const div = document.createElement("div");
    div.className = "recipe-card";

    div.innerHTML = `
        <img src="${meal.strMealThumb}">
        <h4>${meal.strMeal}</h4>
    `;

    // Make entire card clickable (better UX)
    div.onclick = () => viewRecipe(meal.idMeal);

    if (addViewBtn) {
        const btn = document.createElement("button");
        btn.innerText = "View Recipe";

        // Prevent card click conflict
        btn.onclick = (e) => {
            e.stopPropagation();
            viewRecipe(meal.idMeal);
        };

        div.appendChild(btn);
    }

    recipesDiv.appendChild(div);
}


/* ================= SEARCH ================= */
function searchRecipes() {
    const query = searchInput.value.trim();
    if (!query) return;

    recipesDiv.innerHTML = "";
    showLoader();

    // Search across ALL recipes in TheMealDB
    fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${query}`)
        .then(res => res.json())
        .then(data => {
            hideLoader();

            if (!data.meals) {
                recipesDiv.innerHTML = "<p>No recipes found.</p>";
                return;
            }

            data.meals.forEach(meal => {
                showCard(meal, true);
            });
        })
        .catch(error => {
            hideLoader();
            recipesDiv.innerHTML = "<p>Error fetching recipes.</p>";
            console.error("Search error:", error);
        });
}

/* ================= VIEW RECIPE POPUP ================= */
function viewRecipe(id) {
    fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`)
        .then(r => r.json())
        .then(d => {
            currentMeal = d.meals[0];

            popup.style.display = "block";
            popupTitle.innerText = currentMeal.strMeal;
            popupImg.src = currentMeal.strMealThumb;
            ytLink.href = currentMeal.strYoutube || "#";

            popupIngredients.innerHTML = "";
            popupInstructions.innerHTML = "";

            for (let i = 1; i <= 20; i++) {
                const ing = currentMeal[`strIngredient${i}`];
                if (ing && ing.trim() !== "") {
                    popupIngredients.innerHTML += `<li>${ing}</li>`;
                }
            }

            currentMeal.strInstructions
                .split(".")
                .forEach(s => {
                    if (s.trim()) {
                        popupInstructions.innerHTML += `<li>${s.trim()}</li>`;
                    }
                });
        });
}


/* ================= CLOSE POPUP ================= */
function closePopup() {
    popup.style.display = "none";
}

// Close popup if clicking outside the card
popup.onclick = (e) => {
    if(e.target === popup) closePopup();
}

/* ================= ADD FAVORITE ================= */
function addFavorite() {
    if (!favorites.find(f => f.idMeal === currentMeal.idMeal)) {
        favorites.push(currentMeal);
        localStorage.setItem("favorites", JSON.stringify(favorites));
        alert("Added to favorites!");
    }
}

/* ================= LOAD RANDOM ON START ================= */
loadHome();
