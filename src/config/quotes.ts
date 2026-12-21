import type { PhotoId } from "./themes";

export interface Quote {
  /** A line break starts a new line of verse */
  text: string;
  by: string;
  from: string;
  /** The photo behind it, from public/wallpapers */
  photo: PhotoId;
}

/**
 * The quotes on Internet Explorer's home page. Add, remove or change them freely.
 * Each was checked against the original work on Wikisource. Many quotes shared online were never
 * said by the person named, so look new ones up there too.
 */
export const quotes: Quote[] = [
  { text: "The woods are lovely, dark and deep,\nBut I have promises to keep,\nAnd miles to go before I sleep.", by: "Robert Frost", from: "Stopping by Woods on a Snowy Evening", photo: "pines" },
  { text: "Two roads diverged in a wood, and I—\nI took the one less traveled by,\nAnd that has made all the difference.", by: "Robert Frost", from: "The Road Not Taken", photo: "autumn" },
  { text: "If you have built castles in the air, your work need not be lost; that is where they should be. Now put the foundations under them.", by: "Henry David Thoreau", from: "Walden", photo: "redrocks" },
  { text: "Heaven is under our feet as well as over our heads.", by: "Henry David Thoreau", from: "Walden", photo: "lake" },
  { text: "If one advances confidently in the direction of his dreams, and endeavors to live the life which he has imagined, he will meet with a success unexpected in common hours.", by: "Henry David Thoreau", from: "Walden", photo: "desert" },
  { text: "What is now proved was once only imagined.", by: "William Blake", from: "The Marriage of Heaven and Hell", photo: "northern" },
  { text: "To see a World in a Grain of Sand\nAnd a Heaven in a Wild Flower,\nHold Infinity in the palm of your hand\nAnd Eternity in an hour.", by: "William Blake", from: "Auguries of Innocence", photo: "desert" },
  { text: "Hope is the thing with feathers\nThat perches in the soul.", by: "Emily Dickinson", from: "Hope is the thing with feathers", photo: "lavender" },
  { text: "Exultation is the going\nOf an inland soul to sea.", by: "Emily Dickinson", from: "Setting Sail", photo: "coast" },
  { text: "I dwell in Possibility,\nA fairer house than Prose.", by: "Emily Dickinson", from: "I dwell in Possibility", photo: "canyon" },
  { text: "Nothing great was ever achieved without enthusiasm.", by: "Ralph Waldo Emerson", from: "Circles", photo: "waterfall" },
  { text: "Where the mind is without fear and the head is held high;\nWhere knowledge is free.", by: "Rabindranath Tagore", from: "Gitanjali", photo: "lake" },
  { text: "If you shed tears when you miss the sun, you also miss the stars.", by: "Rabindranath Tagore", from: "Stray Birds", photo: "northern" },
  { text: "The butterfly counts not months but moments,\nand has time enough.", by: "Rabindranath Tagore", from: "Fireflies", photo: "tulips" },
  { text: "Let your life lightly dance on the edges of Time like dew on the tip of a leaf.", by: "Rabindranath Tagore", from: "The Gardener", photo: "forest" },
  { text: "In every walk with Nature one receives far more than he seeks.", by: "John Muir", from: "Steep Trails", photo: "forest" },
  { text: "To-morrow is a new day with no mistakes in it yet.", by: "L. M. Montgomery", from: "Anne of Green Gables", photo: "lavender" },
  { text: "I'm not afraid of storms, for I'm learning how to sail my ship.", by: "Louisa May Alcott", from: "Little Women", photo: "coast" },
  { text: "To strive, to seek, to find, and not to yield.", by: "Alfred Tennyson", from: "Ulysses", photo: "redrocks" },
  { text: "Afoot and light-hearted I take to the open road,\nHealthy, free, the world before me.", by: "Walt Whitman", from: "Song of the Open Road", photo: "autumn" },
  { text: "There is a pleasure in the pathless woods,\nThere is a rapture on the lonely shore.", by: "Lord Byron", from: "Childe Harold's Pilgrimage", photo: "pines" },
  { text: "A thing of beauty is a joy for ever.", by: "John Keats", from: "Endymion", photo: "tulips" },
  { text: "The Analytical Engine weaves algebraical patterns just as the Jacquard-loom weaves flowers and leaves.", by: "Ada Lovelace", from: "Notes on the Analytical Engine", photo: "canyon" },
  { text: "Our doubts are traitors,\nAnd make us lose the good we oft might win,\nBy fearing to attempt.", by: "William Shakespeare", from: "Measure for Measure", photo: "waterfall" },
];
