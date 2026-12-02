export const parseApiError = (error, fallbackMessage = 'Something went wrong. Please try again.') => {
  const responseData = error?.response?.data;
  const message = responseData?.message || error?.message || fallbackMessage;

  const fieldErrors = {};
  const errorsList = responseData?.data?.errors;

  if (Array.isArray(errorsList)) {
    for (const item of errorsList) {
      if (item?.field && item?.message && !fieldErrors[item.field]) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  return { message, fieldErrors };
};
