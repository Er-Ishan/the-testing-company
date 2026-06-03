import gallery1 from "../../assets/images/gallery/gallery-1.png";
import gallery2 from "../../assets/images/gallery/gallary-2.png";
import gallery3 from "../../assets/images/gallery/gallery-3.png";
import gallery4 from "../../assets/images/gallery/gallery-4.png";
import gallery5 from "../../assets/images/gallery/gallery-5.png";
import gallery6 from "../../assets/images/gallery/gallery-6.png";


type GalleryItem = {
    id: number;
    image: string;
    link: string;
};

export const galleryData: GalleryItem[] = [
    {
        id: 1,
        image: gallery1,
        link: "/inner/product-details",
    },
    {
        id: 2,
        image: gallery2,
        link: "/inner/product-details",
    },
    {
        id: 3,
        image: gallery3,
        link: "/inner/product-details",
    },
    {
        id: 4,
        image: gallery4,
        link: "/inner/product-details",
    },
    {
        id: 5,
        image: gallery5,
        link: "/inner/product-details",
    },
    {
        id: 6,
        image: gallery6,
        link: "/inner/product-details",
    },
    {
        id: 7,
        image: gallery3,
        link: "/inner/product-details",
    },
    {
        id: 8,
        image: gallery4,
        link: "/inner/product-details",
    },
];
