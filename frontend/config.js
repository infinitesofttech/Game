// Where the REST API lives. This is the only line to change when the server moves.
// While developing: the same computer that served this page, port 8000.
// Published or packaged app: put the full address, e.g. "https://yourname.pythonanywhere.com"
var PKC_CONFIG = {
  API_URL: location.protocol.indexOf("http") === 0 ? location.protocol + "//" + location.hostname + ":8000" : ""
};
