(function(){
  angular.module('recipeApp', [])
  // Directive to read file input
  .directive('fileRead', [function(){
    return {
      scope: { fileRead: '=' },
      link: function(scope, element){
        element.bind('change', function(e){
          var file = (e.srcElement || e.target).files[0];
          if(!file) return;
          var reader = new FileReader();
          reader.onload = function(evt){
            scope.$apply(function(){ scope.fileRead = evt.target.result; });
          };
          reader.readAsDataURL(file);
        });
      }
    };
  }])
  // Service to handle localStorage
  .factory('RecipeService', ['$window', function($window){
    var STORAGE_KEY = 'recipes_v2';
    var recipes = [];

    function load(){ 
      var raw = $window.localStorage.getItem(STORAGE_KEY);
      recipes = raw ? JSON.parse(raw) : [];
      return recipes;
    }
    function save(){ $window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes)); }
    function all(){ return recipes; }
    function add(r){ r.id = Date.now(); recipes.unshift(r); save(); }
    function update(updated){ 
      for(var i=0;i<recipes.length;i++){
        if(recipes[i].id === updated.id){ recipes[i] = updated; save(); return; }
      }
    }
    function remove(id){
      recipes = recipes.filter(x => x.id !== id);
      save();
    }
    load();
    return { load, save, all, add, update, remove };
  }])
  // Main Controller
  .controller('MainCtrl', ['RecipeService', '$scope', function(RecipeService, $scope){
    var vm = this;
    vm.recipes = RecipeService.all();
    vm.form = {};
    vm.editing = false;
    vm.viewing = null;
    vm.searchText = '';
    vm.perPageOptions = [3,5,8,12];
    vm.perPage = 5;
    vm.currentPage = 0;
    vm.pageCount = 1;
    vm.filteredCount = vm.recipes.length;

    // Pagination Update
    vm.updatePagination = function(){
      var arr = vm.recipes.filter(vm.searchFilter);
      vm.filteredCount = arr.length;
      vm.pageCount = Math.max(1, Math.ceil(vm.filteredCount / vm.perPage));
      if(vm.currentPage >= vm.pageCount) vm.currentPage = vm.pageCount - 1;
    };

    // Search filter
    vm.searchFilter = function(item){
      if(!vm.searchText) return true;
      var q = vm.searchText.toLowerCase();
      return (item.title||'').toLowerCase().includes(q) || (item.ingredients||'').toLowerCase().includes(q);
    };

    // Save or Update Recipe
    vm.saveRecipe = function(form){
      if(form.$invalid){ form.$setSubmitted(); return; }
      var payload = { title: vm.form.title, ingredients: vm.form.ingredients, instructions: vm.form.instructions, imageData: vm.form.imageData || null };
      if(vm.editing && vm.form.id){ payload.id = vm.form.id; RecipeService.update(payload); vm.editing=false; } 
      else { RecipeService.add(payload); }
      vm.recipes = RecipeService.all();
      vm.resetForm();
      vm.updatePagination();
    };

    vm.startEdit = function(recipe){ vm.editing=true; vm.form = angular.copy(recipe); window.scrollTo({top:0,behavior:'smooth'}); };
    vm.deleteRecipe = function(recipe){ if(!confirm('Delete "'+recipe.title+'"?')) return; RecipeService.remove(recipe.id); vm.recipes = RecipeService.all(); vm.updatePagination(); };
    vm.viewRecipe = function(recipe){ vm.viewing = recipe; };
    vm.resetForm = function(){ vm.form={}; vm.editing=false; if($scope.recipeForm){ $scope.recipeForm.$setPristine(); $scope.recipeForm.$setUntouched(); } };

    // Pagination helpers
    vm.prevPage = function(){ if(vm.currentPage>0) vm.currentPage--; };
    vm.nextPage = function(){ if(vm.currentPage<vm.pageCount-1) vm.currentPage++; };
    vm.gotoPage = function(n){ vm.currentPage = n; };

    $scope.$watchGroup([()=>vm.searchText, ()=>vm.perPage], ()=>{ vm.currentPage=0; vm.updatePagination(); });
    vm.updatePagination();
  }]);
})();
