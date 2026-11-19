import CategoryCard from "./CategoryCard.jsx"
import allIconUrl from "../../assets/category-icons/Group.svg"
import "./CategorySection.css"

function CategorySection({ products, selectedCategory, setSelectedCategory }) {
    const seeNames = new Set()
    const uniqueCategories = products
        .map(product => product.category)
        .filter(category => {
            const key = category.name.trim().toLowerCase()

            if (seeNames.has(key)) return false
            seeNames.add(key)
            return true
        })
    const categories = [
        {
            name: "All",
            iconUrl: allIconUrl
        },
		...uniqueCategories
	]

    return (
        <section className="category-section">
            <h3 className="header category-header">
                Categories
            </h3>

            <div className="category-cards-cont">
                {categories.map(category => (
                    <CategoryCard
                        key={category.name.toLowerCase().trim()}
                        category={category}
                        isSelected={selectedCategory === category.name}
                        onSelect={setSelectedCategory}
                    />
                ))}
            </div>
        </section>
    )
}

export default CategorySection