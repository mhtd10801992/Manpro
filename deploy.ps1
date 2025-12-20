# Build and deploy ManPro to Firebase
Write-Host "`n🚀 Building ManPro Dashboard..." -ForegroundColor Cyan
Set-Location -Path "frontend"

# Build the React app
npm run build

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Build successful!" -ForegroundColor Green
    
    Set-Location -Path ".."
    
    Write-Host "`n📤 Deploying to Firebase..." -ForegroundColor Cyan
    Write-Host "   - Hosting (frontend)" -ForegroundColor Gray
    Write-Host "   - Firestore rules" -ForegroundColor Gray
    Write-Host "   - Storage rules" -ForegroundColor Gray
    
    firebase deploy --only hosting,firestore:rules,storage:rules
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "`n✅ Deployment complete!" -ForegroundColor Green
        Write-Host "🌐 Visit: https://try1-7d848.web.app" -ForegroundColor Yellow
        Write-Host "`n📂 Data stored in organized structure:" -ForegroundColor Cyan
        Write-Host "   Firestore: manpro/sessions/data/" -ForegroundColor Gray
        Write-Host "   Storage:   manpro/images/" -ForegroundColor Gray
    } else {
        Write-Host "`n❌ Deployment failed!" -ForegroundColor Red
    }
} else {
    Write-Host "`n❌ Build failed!" -ForegroundColor Red
    Set-Location -Path ".."
}
