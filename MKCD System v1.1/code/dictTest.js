autowatch = 0
outlets = 3
inlets = 1

setinletassist(0, "Functions in")

var d = new Dict("pluginPresets")
var curPlugin = "";
var itemPath = "";
var vstpath = ""
var curPluginDisplay = "";

function pluginLoad(target) {
	itemPath = curPlugin + "::items"
	if(d.contains(curPlugin) == 0) {
		const wrapped = ["No Preset"]
		d.replace(itemPath)
		d.set(itemPath,wrapped)
		d.append("PLUGINS-GLOBAL::items",curPluginDisplay)
		outlet(0,"get PLUGINS-GLOBAL")
	}
	else {
		vstpath = d.get(curPlugin + "::vstpath")
	}
	d.set(curPlugin + "::vstpath", vstpath)
	outlet(0,"get " + curPlugin)
	outlet(1,"load " + target + " " + vstpath)
}

function setInfo(curplg, curpre) {
	curPlugin = conformName(curplg,1)
	itemPath = curPlugin + "::items"
	vstpath = d.get(curPlugin + "::vstpath")
	var plgIndex = d.get("PLUGINS-GLOBAL::items").indexOf(curPlugin)
	outlet(0,"get " + curPlugin)
	outlet(0,"set " + plgIndex)
	if(curpre != "") {	
		var curPreset = conformName(curpre, 0)
		curPreset = curPreset.split("~")[1]
		var preIndex = d.get(itemPath).indexOf(curPreset)
		if(preIndex === -1) preIndex = 0
		outlet(1,"menu " + preIndex)
	}
}


function conformName(str,replaceSpace) {
	var fileName = ""
	// is a path
	if(str.search("/") != -1) {
		const pathSplit = str.split("/")
		fileName = pathSplit[pathSplit.length-1]
	}
	else {
		fileName = str
	}
	// has an extension
	if(fileName.search(".") != -1) {
		const nameSplit = fileName.split(".")
		fileName = nameSplit[0]
	}
	if(replaceSpace === 1) {
		fileName = fileName.replace(/ /g, "_")
	}
	//outlet(1,fileName)
	return fileName
}

function pluginPath(path) {
	curPlugin = conformName(path,1);
	curPluginDisplay = conformName(path,0);
	vstpath = pat
	pluginLoad(0)
}	

/*
function recallLast() {
	curPlugin = d.get("PLUGINS-GLOBAL::items")[d.get("PLUGINS-GLOBAL::curPlg")]
	pluginLoad(0)
}
*/

function recallPlugin(preNum) {
	curPlugin = d.get("PLUGINS-GLOBAL::items")[preNum]
	pluginLoad(0)
}


function setNewVoices(total, change) {
	if(change > 0) {
		var start = total - change
		for(i = start + 1; i <= total; i++) {
			pluginLoad(i)
			outlet(1, "up target " + i)
		}
	}
}


function setPluginName(str) {
	curPlugin = str;
	post(curPlugin)
}

function getPluginName() {
	outlet(1,curPlugin)
}

function savePreset(setName) {
	if(setName.toLowerCase === "no preset") {
		return
	}
	var fileName = curPlugin + "~" + setName + ".fxp"
	d.set(curPlugin + "::" + setName, fileName)
	var preNum = d.get(itemPath).indexOf(setName)
	if(preNum === -1) {
		d.append(curPlugin + "::items", setName)
		preNum = d.get(itemPath).length - 1
	}
	outlet(0,"get " + curPlugin)
	outlet(1,"save " + fileName) 
	outlet(1,"menu " + preNum)
	outlet(2,"Done!")
}

function removePreset(preName,preNum) {
	if(preName === "No Preset") {
		return
	}
	var fileName = d.get(curPlugin + "::" + preName)
	d.remove(curPlugin + "::" + preName)
	var items = d.get(itemPath)
	items.splice(preNum,1)
	d.set(itemPath,items)
	outlet(1, "rm" + " " + fileName)
	outlet(0,"get " + curPlugin)
}

function recall(preNum) {
	var d = new Dict("pluginPresets")
	var preset = 0
	var presetName = ""
	if(presetName.localeCompare("No Preset") === 0) {
		outlet(2,"No Preset Selected")
	}
	else {
		if(preNum != 0) {
			presetName = d.get(curPlugin + "::items[" + preNum + "]").toString()
			preset = d.get(curPlugin + "::" + presetName)
		}
		outlet(1,"recall " + preset)
		outlet(2,"Done!")
	}
	
}

