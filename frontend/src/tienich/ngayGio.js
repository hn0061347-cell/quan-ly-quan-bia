export const formatDateVN = (dateObj) => {
  const d = new Date(dateObj);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export const formatDateInput = (dateObj) => {
  const d = new Date(dateObj);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export const formatTimeInput = (dateObj) => {
  const d = new Date(dateObj);
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
};

export const parseISODateTimeInput = (dateStr, timeStr) => {
  if (
    typeof dateStr !== "string" ||
    typeof timeStr !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim()) ||
    !/^\d{2}:\d{2}(:\d{2})?$/.test(timeStr.trim())
  ) {
    return null;
  }
  const [year, month, day] = dateStr.trim().split("-").map(Number);
  const [hour, minute] = timeStr.trim().split(":").map(Number);
  if (hour > 23 || minute > 59) return null;
  const result = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    isNaN(result.getTime()) ||
    result.getFullYear() !== year ||
    result.getMonth() !== month - 1 ||
    result.getDate() !== day
  ) {
    return null;
  }
  return result;
};

export const parseVNDateTime = (dateStr, timeStr) => {
  if (typeof dateStr !== "string" || typeof timeStr !== "string") return null;
  const dateParts = dateStr.trim().split("/");
  const timeParts = timeStr.trim().split(":");
  if (dateParts.length !== 3 || timeParts.length < 2 || timeParts.length > 3) {
    return null;
  }
  if (
    !/^\d{1,2}$/.test(dateParts[0]) ||
    !/^\d{1,2}$/.test(dateParts[1]) ||
    !/^\d{4}$/.test(dateParts[2]) ||
    !/^\d{1,2}$/.test(timeParts[0]) ||
    !/^\d{1,2}$/.test(timeParts[1])
  ) {
    return null;
  }

  const day = parseInt(dateParts[0], 10);
  const month = parseInt(dateParts[1], 10) - 1;
  const year = parseInt(dateParts[2], 10);
  const hour = parseInt(timeParts[0], 10);
  const minute = parseInt(timeParts[1], 10);

  if (
    day < 1 ||
    day > 31 ||
    month < 0 ||
    month > 11 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  const result = new Date(year, month, day, hour, minute, 0, 0);
  if (
    isNaN(result.getTime()) ||
    result.getFullYear() !== year ||
    result.getMonth() !== month ||
    result.getDate() !== day ||
    result.getHours() !== hour ||
    result.getMinutes() !== minute
  ) {
    return null;
  }
  return result;
};
