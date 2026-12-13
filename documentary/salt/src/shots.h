#include "cluster.h"
void shots(string s){
 if(s=="sea"||s=="grain"||s=="title"||s=="final")macro(s);
 else if(s=="pair")ionpair();
 else if(s=="lattice"||s=="crumble"||s=="rim"||s=="equil")lattice(s);
 else if(s=="helium"||s=="contact"||s=="quench"||s=="boundary")cluster(s);
 else quantum(s);
}
