// Where the REST API lives.
// On your own computer (game served on port 5173) it uses the local server; everywhere else,
// including the Android app, it uses the live one.
var PKC_CONFIG = {
  API_URL: location.protocol.indexOf("http") !== 0 ? "" :
    location.port === "5173" ? location.protocol + "//" + location.hostname + ":8000" :
    "https://patangkapo.pythonanywhere.com"
};
