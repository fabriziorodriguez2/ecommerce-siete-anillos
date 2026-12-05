function cloudinaryDeliveryUrl(secureUrl: string, width = 1600) {
  try {
    const url = new URL(secureUrl);
    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com") return secureUrl;
    url.pathname = url.pathname.replace(
      "/image/upload/",
      `/image/upload/f_auto,q_auto,c_limit,w_${Math.max(1, Math.trunc(width))}/`,
    );
    return url.toString();
  } catch {
    return secureUrl;
  }
}

export { cloudinaryDeliveryUrl };
