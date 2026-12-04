import { Search } from "lucide-react";

const SearchBar = ({ onSearch }) => {
  return (
    <form
      className="relative"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(event.currentTarget.elements.newsSearch.value);
      }}
    >
      <input
        name="newsSearch"
        type="text"
        placeholder="Search news..."
        aria-label="Search news"
        className="w-full bg-[#031325] border border-white/10 rounded-xl px-5 py-3 text-white"
      />

      <button type="submit" aria-label="Submit news search" className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
        <Search size={18} />
      </button>
    </form>
  );
};

export default SearchBar;
