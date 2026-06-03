import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { motion } from "framer-motion"
import Footer from '../common/Footer';
import HeaderThree from './HeaderThree';
import ParkingSearchEditForm from '../../components/parking/ParkingSearchEditForm';
import {
    formatDateDisplay,
    getStoredDateTime,
    splitDateTime,
    type ParkingProduct,
    type PromoData,
    type BookingLocationState,
} from '../../utils/parkingSearch';
import {
    applyPromoDiscount,
    searchParkingDeals,
} from '../../services/parkingApi';

const DEFAULT_DROP = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return `${d.toISOString().split("T")[0]} 10:00`;
})();

const DEFAULT_RETURN = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 9);
    return `${d.toISOString().split("T")[0]} 10:00`;
})();

const FALLBACK_IMAGE =
    "https://blog.getmyparking.com/wp-content/uploads/2018/07/airport-parking-1.jpg";

const PricingThree: React.FC = () => {
    const navigate = useNavigate();

    const [showSearchForm, setShowSearchForm] = useState(false);
    const [airport, setAirport] = useState("Bristol");
    const [dropDateState, setDropDateState] = useState(DEFAULT_DROP);
    const [returnDateState, setReturnDateState] = useState(DEFAULT_RETURN);
    const [promoCode, setPromoCode] = useState("");
    const [promoData, setPromoData] = useState<PromoData | null>(null);
    const [promoError, setPromoError] = useState("");
    const [returnManuallySet, setReturnManuallySet] = useState(false);

    const [products, setProducts] = useState<ParkingProduct[]>([]);
    const [pricing, setPricing] = useState<Record<number, number>>({});
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const runSearch = useCallback(async (
        drop: string,
        ret: string,
        selectedAirport: string,
        promo: string
    ) => {
        setLoading(true);
        setLoadError("");

        const result = await searchParkingDeals(drop, ret, selectedAirport, promo);

        setProducts(result.products);
        setPricing(result.pricing);
        setPromoData(result.promoData);
        setPromoError(result.promoError);
        setLoadError(result.loadError);
        setLoading(false);
    }, []);

    useEffect(() => {
        let cancelled = false;

        const drop = getStoredDateTime("dropDate", DEFAULT_DROP);
        const ret = getStoredDateTime("returnDate", DEFAULT_RETURN);
        const selectedAirport = localStorage.getItem("selectedAirport") || "Bristol";
        const storedPromo = localStorage.getItem("promoCode") || "";

        setDropDateState(drop);
        setReturnDateState(ret);
        setAirport(selectedAirport);
        setPromoCode(storedPromo);

        (async () => {
            setLoading(true);
            setLoadError("");
            const result = await searchParkingDeals(drop, ret, selectedAirport, storedPromo);
            if (cancelled) return;
            setProducts(result.products);
            setPricing(result.pricing);
            setPromoData(result.promoData);
            setPromoError(result.promoError);
            setLoadError(result.loadError);
            setLoading(false);
        })();

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
    }, []);

    const handleSearch = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!dropDateState || !returnDateState) {
            setLoadError("Please select both drop-off and return dates.");
            return;
        }

        const dropParts = splitDateTime(dropDateState);
        const returnParts = splitDateTime(returnDateState);

        if (returnParts.date < dropParts.date) {
            setLoadError("Return date must be on or after drop-off date.");
            return;
        }

        localStorage.setItem("dropDate", dropDateState);
        localStorage.setItem("returnDate", returnDateState);
        localStorage.setItem("selectedAirport", airport);

        if (promoCode.trim()) {
            localStorage.setItem("promoCode", promoCode.trim());
        } else {
            localStorage.removeItem("promoCode");
        }

        setShowSearchForm(false);
        await runSearch(dropDateState, returnDateState, airport, promoCode.trim());
    };

    const getFinalPrice = (item: ParkingProduct): number => {
        const basePrice = Number(pricing[item.id] || 0);
        if (!basePrice) return Infinity;
        return applyPromoDiscount(basePrice, promoData);
    };

    const sortedProducts = [...products].sort(
        (a, b) => getFinalPrice(a) - getFinalPrice(b)
    );

    const productFeatures = (item: ParkingProduct): string[] => {
        return [
            item.point_1,
            item.point_2,
            item.point_3,
            item.point_4,
            item.point_5,
            item.point_6,
        ].filter((p): p is string => Boolean(p));
    };

    const handleBookNow = (item: ParkingProduct) => {
        const basePrice = Number(pricing[item.id] || 0);
        const finalPrice = applyPromoDiscount(basePrice, promoData);
        const discountAmount = basePrice - finalPrice;

        const state: BookingLocationState = {
            productId: item.id,
            dropDate: dropDateState,
            returnDate: returnDateState,
            travelling_from: airport,
            basePrice,
            discountAmount,
            finalPrice: Math.max(0, finalPrice),
            promo: promoData,
            product_overview: item.product_overview,
            product_description: item.product_description,
            dropoff_procedure: item.dropoff_procedure,
        };

        navigate("/booking-form", { state });
    };

    return (
        <>
            <HeaderThree />
            <section className="pricing-two pricing-quotes-page" style={{ paddingTop: "40px" }}>
                <div style={{ marginBottom: "40px", textAlign: "center" }}>
                    <h2
                        style={{
                            fontSize: "42px",
                            fontWeight: "700",
                            marginBottom: "10px"
                        }}
                    >
                        <span style={{ color: "var(--gorent-base)" }}>{airport}</span> Airport Parking Deals
                    </h2>

                    <p
                        style={{
                            fontSize: "18px",
                            color: "#777",
                            marginBottom: "12px"
                        }}
                    >
                        Compare secure and affordable airport parking options
                    </p>

                    {dropDateState && returnDateState && (
                        <p style={{ fontSize: "16px", marginBottom: "16px" }}>
                            <strong>
                                {formatDateDisplay(dropDateState)} {splitDateTime(dropDateState).time}
                            </strong>
                            {" — "}
                            <strong>
                                {formatDateDisplay(returnDateState)} {splitDateTime(returnDateState).time}
                            </strong>
                        </p>
                    )}

                    {promoData && (
                        <p className="text-success mb-2">
                            Promo applied: {promoData.discount_value}
                            {promoData.discount_type === "percentage" ? "%" : "£"} off
                        </p>
                    )}

                    {promoError && (
                        <p className="text-danger mb-2">{promoError}</p>
                    )}

                    <button
                        type="button"
                        className="thm-btn text-white"
                        style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
                        onClick={() => setShowSearchForm((prev) => !prev)}
                    >
                        <span className="fas fa-edit"></span>
                        {showSearchForm ? "Hide Search" : "Edit Search"}
                    </button>
                </div>

                {showSearchForm && (
                    <ParkingSearchEditForm
                        selectedAirport={airport}
                        dropDateState={dropDateState}
                        returnDateState={returnDateState}
                        promoCode={promoCode}
                        promoError={promoError}
                        promoData={promoData}
                        returnManuallySet={returnManuallySet}
                        searching={loading}
                        onAirportChange={setAirport}
                        onDropDateStateChange={setDropDateState}
                        onReturnDateStateChange={setReturnDateState}
                        onPromoCodeChange={setPromoCode}
                        onReturnManuallySet={setReturnManuallySet}
                        onSubmit={handleSearch}
                    />
                )}

                <div className="container">
                    {loading && (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <p className="mt-3 fw-semibold">Searching parking deals...</p>
                        </div>
                    )}

                    {!loading && loadError && (
                        <div className="alert alert-warning text-center mb-4" role="alert">
                            {loadError}
                        </div>
                    )}

                    {!loading && !loadError && sortedProducts.length === 0 && (
                        <p className="text-center text-muted py-4">
                            No products available. Click Edit Search to try different dates or times.
                        </p>
                    )}

                    {!loading && sortedProducts.length > 0 && (
                        <div className="row g-4">
                            {sortedProducts.map((plan) => {
                                const basePrice = Number(pricing[plan.id] || 0);
                                const finalPrice = applyPromoDiscount(basePrice, promoData);
                                const features = productFeatures(plan);

                                return (
                                    <div
                                        key={plan.id}
                                        className="col-xl-4 col-lg-4 col-md-6"
                                    >
                                        <div
                                            className="pricing-two__single"
                                            style={{
                                                border: "2px solid #e5e5e5",
                                                boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
                                                padding: "25px",
                                                borderRadius: "20px",
                                                background: "#fff",
                                                height: "100%",
                                                display: "flex",
                                                flexDirection: "column",
                                            }}
                                        >
                                            <div
                                                className="pricing-two__left-content"
                                                style={{ marginBottom: "20px" }}
                                            >
                                                <motion.div
                                                    initial={{ x: -80, opacity: 0 }}
                                                    whileInView={{ x: 0, opacity: 1 }}
                                                    transition={{
                                                        duration: 0.3,
                                                        ease: "easeOut"
                                                    }}
                                                    viewport={{ amount: 0.01, once: true }}
                                                    className="pricing-two__img"
                                                >
                                                    <img
                                                        src={plan.image_data || FALLBACK_IMAGE}
                                                        alt={plan.product_name}
                                                        style={{
                                                            height: "140px",
                                                            width: "100%",
                                                            objectFit: "contain",
                                                        }}
                                                    />
                                                </motion.div>
                                                <div className="pricing-two__img-content">
                                                    <h3 className="pricing-two__title">
                                                        {plan.product_name}
                                                    </h3>
                                                    {plan.service_type && (
                                                        <p style={{ color: "#777", fontSize: "14px" }}>
                                                            {plan.service_type}
                                                        </p>
                                                    )}
                                                    {plan.nonflex && (
                                                        <span
                                                            style={{
                                                                fontSize: "12px",
                                                                fontWeight: 600,
                                                                color: plan.nonflex === "Refundable" ? "#198754" : "#dc3545",
                                                            }}
                                                        >
                                                            {plan.nonflex}
                                                        </span>
                                                    )}
                                                    <h2 className="pricing-two__price-box mt-2">
                                                        {basePrice ? (
                                                            <>
                                                                {promoData && (
                                                                    <small
                                                                        className="text-muted text-decoration-line-through d-block"
                                                                        style={{ fontSize: "16px" }}
                                                                    >
                                                                        £{basePrice.toFixed(2)}
                                                                    </small>
                                                                )}
                                                                £{finalPrice.toFixed(2)}
                                                            </>
                                                        ) : (
                                                            <span style={{ fontSize: "18px" }}>Price loading...</span>
                                                        )}
                                                    </h2>
                                                </div>
                                            </div>

                                            <div className="pricing-two__right-content" style={{ flexGrow: 1 }}>
                                                <ul className="list-unstyled pricing-two__points">
                                                    {(features.length > 0 ? features : [
                                                        "Secure airport parking",
                                                        "Easy terminal access",
                                                        "Online booking",
                                                    ]).map((feature, index) => (
                                                        <li key={index}>
                                                            <div className="icon">
                                                                <span className="fas fa-check"></span>
                                                            </div>
                                                            <div className="text">
                                                                <p>{feature}</p>
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>

                                                <div className="pricing-two__btn-box mt-auto">
                                                    <button
                                                        type="button"
                                                        className="thm-btn text-white w-100"
                                                        disabled={!basePrice}
                                                        onClick={() => handleBookNow(plan)}
                                                    >
                                                        Book Now
                                                        <span className="fas fa-arrow-right"></span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>
            <Footer />
        </>
    );
};

export default PricingThree;
