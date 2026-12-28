autowatch = 0;
outlets = 1;

function setpatchername (aString) {
	if (aString != "#1") // so, no error when #1 received
	this.patcher.box.varname = aString;
	outlet (0,"bang");
}

function getpatchername() {
	outlet(0,this.patcher.box.varname)
}

function getparentpatchername() {
	outlet(0,this.patcher.parentpatcher.box.varname)
}

function reset() {
	var obj = this.patcher.getnamed("bptest")
	obj.setattr("name","dp-temp");
	//obj.setattr("name","single-module");
}